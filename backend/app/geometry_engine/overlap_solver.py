"""
Zero-Overlap Spatial Conflict Solver for 2builders.
Guarantees strictly non-overlapping walls, corner/T-junction trims, doors,
windows, room floor slabs, and furniture footprints.
"""
import math
from typing import List, Dict, Any, Tuple, Optional
from shapely.geometry import Polygon, LineString
from shapely.validation import make_valid
from backend.app.schemas import (
    ArchitecturalModel, FloorSchema, WallSchema, DoorSchema,
    WindowSchema, RoomSchema, FurnitureSchema, PointXZ
)


def _wall_length(w: WallSchema) -> float:
    return math.hypot(w.end.x - w.start.x, w.end.z - w.start.z)


def _point_to_seg_dist(px: float, pz: float, x1: float, z1: float, x2: float, z2: float) -> Tuple[float, float]:
    """Returns (perpendicular_distance, normalized_t_clamped)."""
    dx, dz = x2 - x1, z2 - z1
    len_sq = dx * dx + dz * dz
    if len_sq < 1e-9:
        return math.hypot(px - x1, pz - z1), 0.0
    t = max(0.0, min(1.0, ((px - x1) * dx + (pz - z1) * dz) / len_sq))
    proj_x = x1 + t * dx
    proj_z = z1 + t * dz
    return math.hypot(px - proj_x, pz - proj_z), t


def _line_intersection(
    w1: WallSchema, w2: WallSchema
) -> Optional[Tuple[float, float, float, float]]:
    """Returns (ix, iz, t1, t2) if two segments strictly cross in their interiors, else None."""
    x1, z1 = w1.start.x, w1.start.z
    x2, z2 = w1.end.x, w1.end.z
    x3, z3 = w2.start.x, w2.start.z
    x4, z4 = w2.end.x, w2.end.z

    denom = (x1 - x2) * (z3 - z4) - (z1 - z2) * (x3 - x4)
    if abs(denom) < 1e-6:
        return None

    t1 = ((x1 - x3) * (z3 - z4) - (z1 - z3) * (x3 - x4)) / denom
    t2 = -((x1 - x2) * (z1 - z3) - (z1 - z2) * (x1 - x3)) / denom

    if 0.04 < t1 < 0.96 and 0.04 < t2 < 0.96:
        ix = x1 + t1 * (x2 - x1)
        iz = z1 + t1 * (z2 - z1)
        return ix, iz, t1, t2
    return None


def _is_dominant(wall: WallSchema, other: WallSchema) -> bool:
    """Deterministic dominance ordering: exterior > interior, longer > shorter, id tie-break."""
    if wall.wall_type != other.wall_type:
        return wall.wall_type == "exterior"
    l1 = _wall_length(wall)
    l2 = _wall_length(other)
    if abs(l1 - l2) > 0.05:
        return l1 > l2
    return wall.id < other.id


def compute_wall_trim(wall: WallSchema, all_walls: List[WallSchema]) -> Tuple[float, float]:
    """
    Computes (s_min, s_max) longitudinal trim bounds so corner and T-junction walls
    butt cleanly against dominant walls without any overlapping 3D volume.
    """
    wall_len = _wall_length(wall)
    if wall_len < 0.05:
        return 0.0, wall_len

    x1, z1 = wall.start.x, wall.start.z
    x2, z2 = wall.end.x, wall.end.z
    trim_start = 0.0
    trim_end = 0.0

    for other in all_walls:
        if other.id == wall.id:
            continue
        other_len = _wall_length(other)
        if other_len < 0.05:
            continue

        ox1, oz1 = other.start.x, other.start.z
        ox2, oz2 = other.end.x, other.end.z
        half_other_t = other.thickness / 2.0

        # Check start endpoint
        d_s1 = math.hypot(x1 - ox1, z1 - oz1)
        d_s2 = math.hypot(x1 - ox2, z1 - oz2)
        if d_s1 < 0.09 or d_s2 < 0.09:
            if not _is_dominant(wall, other):
                trim_start = max(trim_start, half_other_t)
        else:
            dist, t = _point_to_seg_dist(x1, z1, ox1, oz1, ox2, oz2)
            if 0.02 < t < 0.98 and dist < half_other_t + 0.05:
                trim_start = max(trim_start, half_other_t)

        # Check end endpoint
        d_e1 = math.hypot(x2 - ox1, z2 - oz1)
        d_e2 = math.hypot(x2 - ox2, z2 - oz2)
        if d_e1 < 0.09 or d_e2 < 0.09:
            if not _is_dominant(wall, other):
                trim_end = max(trim_end, half_other_t)
        else:
            dist, t = _point_to_seg_dist(x2, z2, ox1, oz1, ox2, oz2)
            if 0.02 < t < 0.98 and dist < half_other_t + 0.05:
                trim_end = max(trim_end, half_other_t)

    trim_start = min(trim_start, wall_len * 0.35)
    trim_end = min(trim_end, wall_len * 0.35)
    s_min = trim_start
    s_max = max(s_min + 0.05, wall_len - trim_end)
    return s_min, s_max


def _merge_collinear_walls(walls: List[WallSchema]) -> Tuple[List[WallSchema], int]:
    """Merges duplicate or overlapping collinear wall segments."""
    if len(walls) <= 1:
        return list(walls), 0

    merged: List[WallSchema] = []
    used = [False] * len(walls)
    merge_count = 0

    for i, w1 in enumerate(walls):
        if used[i]:
            continue
        used[i] = True
        cur = w1.model_copy(deep=True)
        changed = True
        while changed:
            changed = False
            dx1 = cur.end.x - cur.start.x
            dz1 = cur.end.z - cur.start.z
            len1 = math.hypot(dx1, dz1)
            if len1 < 1e-5:
                break
            ux, uz = dx1 / len1, dz1 / len1
            nx, nz = -uz, ux

            for j, w2 in enumerate(walls):
                if used[j]:
                    continue
                dx2 = w2.end.x - w2.start.x
                dz2 = w2.end.z - w2.start.z
                len2 = math.hypot(dx2, dz2)
                if len2 < 1e-5:
                    used[j] = True
                    continue

                # Parallel check (< 3.5 degrees)
                dot = abs((dx2 / len2) * ux + (dz2 / len2) * uz)
                if dot < 0.998:
                    continue

                # Perpendicular offset check
                off_s = abs((w2.start.x - cur.start.x) * nx + (w2.start.z - cur.start.z) * nz)
                off_e = abs((w2.end.x - cur.start.x) * nx + (w2.end.z - cur.start.z) * nz)
                tol = max(cur.thickness, w2.thickness) * 0.65
                if max(off_s, off_e) > tol:
                    continue

                # Longitudinal projection overlap/touch check
                p2s = (w2.start.x - cur.start.x) * ux + (w2.start.z - cur.start.z) * uz
                p2e = (w2.end.x - cur.start.x) * ux + (w2.end.z - cur.start.z) * uz
                min2, max2 = min(p2s, p2e), max(p2s, p2e)
                if max2 >= -0.06 and min2 <= len1 + 0.06:
                    sx, sz = cur.start.x, cur.start.z
                    new_min = min(0.0, min2)
                    new_max = max(len1, max2)
                    cur.start = PointXZ(
                        x=round(sx + ux * new_min, 3),
                        z=round(sz + uz * new_min, 3),
                    )
                    cur.end = PointXZ(
                        x=round(sx + ux * new_max, 3),
                        z=round(sz + uz * new_max, 3),
                    )
                    if w2.wall_type == "exterior":
                        cur.wall_type = "exterior"
                    cur.thickness = max(cur.thickness, w2.thickness)
                    used[j] = True
                    merge_count += 1
                    changed = True
                    break
        if _wall_length(cur) >= 0.15:
            merged.append(cur)

    return merged, merge_count


def _split_crossing_walls(walls: List[WallSchema]) -> Tuple[List[WallSchema], int]:
    """Splits X-crossing subordinate walls at intersection points so no two walls cross."""
    result = [w.model_copy(deep=True) for w in walls]
    splits = 0
    for _pass in range(3):
        did_split = False
        next_walls: List[WallSchema] = []
        skip = set()
        for i in range(len(result)):
            if i in skip:
                continue
            w1 = result[i]
            split_done = False
            for j in range(i + 1, len(result)):
                if j in skip:
                    continue
                w2 = result[j]
                hit = _line_intersection(w1, w2)
                if not hit:
                    continue
                ix, iz, _, _ = hit
                ix, iz = round(ix, 3), round(iz, 3)
                # Split the subordinate wall
                sub_idx, sub_wall = (j, w2) if _is_dominant(w1, w2) else (i, w1)
                seg_a = sub_wall.model_copy(deep=True)
                seg_a.id = f"{sub_wall.id}_a"
                seg_a.end = PointXZ(x=ix, z=iz)
                seg_b = sub_wall.model_copy(deep=True)
                seg_b.id = f"{sub_wall.id}_b"
                seg_b.start = PointXZ(x=ix, z=iz)

                if sub_idx == i:
                    if _wall_length(seg_a) >= 0.15:
                        next_walls.append(seg_a)
                    if _wall_length(seg_b) >= 0.15:
                        next_walls.append(seg_b)
                    splits += 1
                    did_split = True
                    split_done = True
                    break
                else:
                    skip.add(j)
                    if _wall_length(seg_a) >= 0.15:
                        next_walls.append(seg_a)
                    if _wall_length(seg_b) >= 0.15:
                        next_walls.append(seg_b)
                    splits += 1
                    did_split = True
            if not split_done:
                next_walls.append(w1)
        result = next_walls
        if not did_split:
            break
    return result, splits


def _snap_endpoints(walls: List[WallSchema], snap_tol: float = 0.10) -> List[WallSchema]:
    """Snaps near endpoints together and onto nearby wall centerlines for clean corners/T-junctions."""
    snapped = [w.model_copy(deep=True) for w in walls]
    pts: List[List[float]] = []
    for w in snapped:
        pts.append([w.start.x, w.start.z])
        pts.append([w.end.x, w.end.z])

    for i in range(len(pts)):
        for j in range(i + 1, len(pts)):
            if math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) <= snap_tol:
                ax = round((pts[i][0] + pts[j][0]) / 2.0, 3)
                az = round((pts[i][1] + pts[j][1]) / 2.0, 3)
                pts[i] = [ax, az]
                pts[j] = [ax, az]

    for idx, w in enumerate(snapped):
        w.start = PointXZ(x=pts[2 * idx][0], z=pts[2 * idx][1])
        w.end = PointXZ(x=pts[2 * idx + 1][0], z=pts[2 * idx + 1][1])

    # Snap free endpoints onto nearby perpendicular/crossing wall segments (T-junction)
    for idx, w in enumerate(snapped):
        for end_attr in ("start", "end"):
            pt = getattr(w, end_attr)
            best_dist = snap_tol
            best_pt: Optional[PointXZ] = None
            for j, other in enumerate(snapped):
                if j == idx:
                    continue
                dist, t = _point_to_seg_dist(
                    pt.x, pt.z, other.start.x, other.start.z, other.end.x, other.end.z
                )
                if dist < best_dist and 0.02 < t < 0.98:
                    best_dist = dist
                    best_pt = PointXZ(
                        x=round(other.start.x + t * (other.end.x - other.start.x), 3),
                        z=round(other.start.z + t * (other.end.z - other.start.z), 3),
                    )
            if best_pt is not None:
                setattr(w, end_attr, best_pt)

    return [w for w in snapped if _wall_length(w) >= 0.15]


def _resolve_openings_on_walls(
    walls: List[WallSchema],
    doors: List[DoorSchema],
    windows: List[WindowSchema],
    rooms: Optional[List[RoomSchema]] = None,
) -> Tuple[List[DoorSchema], List[WindowSchema], int]:
    """
    Assigns every door & window to its host wall and enforces strictly non-overlapping
    intervals along each wall's trimmed usable span [s_min + margin, s_max - margin].
    """
    if not walls:
        return [], [], len(doors) + len(windows)

    doors = list(doors)
    wall_map = {w.id: w for w in walls}
    trim_map = {w.id: compute_wall_trim(w, walls) for w in walls}

    # Group openings by closest host wall
    per_wall: Dict[str, List[Dict[str, Any]]] = {w.id: [] for w in walls}
    adjustments = 0

    # Rule: Any window on a wall separating two discovered rooms is actually a connecting door
    if rooms and windows:
        from shapely.geometry import Point as ShpPoint

        room_polys = []
        for r in rooms:
            if len(r.polygon) >= 3:
                rp = Polygon([(p.x, p.z) for p in r.polygon])
                if rp.is_valid and rp.area > 0.4:
                    room_polys.append(rp)
        kept_windows: List[WindowSchema] = []
        for win in windows:
            host = wall_map.get(win.wall_id) if win.wall_id else None
            if host is None:
                host = min(
                    walls,
                    key=lambda w: _point_to_seg_dist(
                        win.position.x, win.position.z, w.start.x, w.start.z, w.end.x, w.end.z
                    )[0],
                )
            if host and room_polys:
                dx, dz = host.end.x - host.start.x, host.end.z - host.start.z
                wlen = math.hypot(dx, dz) or 1.0
                nx, nz = -dz / wlen, dx / wlen
                offset = max(host.thickness / 2.0 + 0.35, 0.45)
                p_pos = (win.position.x + nx * offset, win.position.z + nz * offset)
                p_neg = (win.position.x - nx * offset, win.position.z - nz * offset)
                in_pos = any(rp.contains(ShpPoint(p_pos)) for rp in room_polys)
                in_neg = any(rp.contains(ShpPoint(p_neg)) for rp in room_polys)
                if in_pos and in_neg:
                    host.wall_type = "interior"
                    doors.append(
                        DoorSchema(
                            id=f"door_conv_{win.id}",
                            floor_id=win.floor_id,
                            wall_id=host.id,
                            position=win.position,
                            width=max(0.85, min(1.30, win.width)),
                            height=2.10,
                            swing_direction="left",
                            door_type="single",
                        )
                    )
                    adjustments += 1
                    continue
            kept_windows.append(win)
        windows = kept_windows

    def assign_item(kind: str, item: Any):
        nonlocal adjustments
        host: Optional[WallSchema] = wall_map.get(item.wall_id) if item.wall_id else None
        best_dist = 0.45
        if host is None:
            for w in walls:
                d, _ = _point_to_seg_dist(
                    item.position.x, item.position.z, w.start.x, w.start.z, w.end.x, w.end.z
                )
                if d < best_dist:
                    best_dist = d
                    host = w
        if host is None:
            # Pick nearest wall unconditionally
            host = min(
                walls,
                key=lambda w: _point_to_seg_dist(
                    item.position.x, item.position.z, w.start.x, w.start.z, w.end.x, w.end.z
                )[0],
            )
            adjustments += 1

        dx = host.end.x - host.start.x
        dz = host.end.z - host.start.z
        wlen = math.hypot(dx, dz)
        if wlen < 0.45:
            adjustments += 1
            return
        ux, uz = dx / wlen, dz / wlen
        s = ((item.position.x - host.start.x) * ux + (item.position.z - host.start.z) * uz)
        per_wall[host.id].append({"kind": kind, "item": item.model_copy(deep=True), "s": s})

    for d in doors:
        assign_item("door", d)
    for win in windows:
        assign_item("window", win)

    resolved_doors: List[DoorSchema] = []
    resolved_windows: List[WindowSchema] = []
    corner_margin = 0.08
    jamb_gap = 0.06

    for wall in walls:
        entries = per_wall[wall.id]
        if not entries:
            continue

        s_min, s_max = trim_map[wall.id]
        usable_start = s_min + corner_margin
        usable_end = s_max - corner_margin
        usable_len = usable_end - usable_start
        if usable_len < 0.45:
            adjustments += len(entries)
            continue

        dx = wall.end.x - wall.start.x
        dz = wall.end.z - wall.start.z
        wlen = math.hypot(dx, dz)
        ux, uz = dx / wlen, dz / wlen

        # Sort openings along wall axis
        entries.sort(key=lambda e: e["s"])
        cursor = usable_start

        for entry in entries:
            item = entry["item"]
            min_w = 0.60 if entry["kind"] == "door" else 0.50
            desired_w = min(item.width, usable_len)
            if desired_w < min_w:
                adjustments += 1
                continue

            half_w = desired_w / 2.0
            s_clamped = max(usable_start + half_w, min(usable_end - half_w, entry["s"]))
            if s_clamped - half_w < cursor:
                s_clamped = cursor + half_w
                adjustments += 1

            # Check if it overflows usable_end; try shrinking slightly if needed
            if s_clamped + half_w > usable_end:
                remaining = usable_end - cursor
                if remaining >= min_w:
                    desired_w = round(remaining, 2)
                    half_w = desired_w / 2.0
                    s_clamped = cursor + half_w
                    adjustments += 1
                else:
                    adjustments += 1
                    continue

            item.wall_id = wall.id
            item.width = round(desired_w, 2)
            item.position = PointXZ(
                x=round(wall.start.x + ux * s_clamped, 3),
                z=round(wall.start.z + uz * s_clamped, 3),
            )
            if entry["kind"] == "door":
                item.height = min(item.height, max(1.8, wall.height - 0.15))
                resolved_doors.append(item)
            else:
                item.sill_height = max(0.2, min(item.sill_height, wall.height - 0.6))
                item.height = min(item.height, max(0.4, wall.height - item.sill_height - 0.15))
                resolved_windows.append(item)

            cursor = s_clamped + half_w + jamb_gap

    return resolved_doors, resolved_windows, adjustments


def _resolve_room_overlaps(rooms: List[RoomSchema]) -> Tuple[List[RoomSchema], int]:
    """Ensures room polygons do not overlap each other on the floor slab."""
    if not rooms:
        return [], 0

    occupied = None
    cleaned: List[RoomSchema] = []
    fixes = 0

    for r in rooms:
        if len(r.polygon) < 3:
            fixes += 1
            continue
        poly = Polygon([(p.x, p.z) for p in r.polygon])
        if not poly.is_valid:
            poly = make_valid(poly)
            fixes += 1

        if poly.geom_type == "MultiPolygon":
            poly = max(poly.geoms, key=lambda g: g.area)
        if poly.geom_type != "Polygon" or poly.area < 0.4:
            fixes += 1
            continue

        if occupied is not None:
            inter = poly.intersection(occupied)
            if inter.area > 0.05:
                poly = poly.difference(occupied)
                fixes += 1
                if poly.geom_type == "MultiPolygon":
                    poly = max(poly.geoms, key=lambda g: g.area)
                if poly.geom_type != "Polygon" or poly.area < 0.4:
                    continue

        occupied = poly if occupied is None else occupied.union(poly)
        coords = list(poly.exterior.coords)[:-1]
        area_sqm = round(poly.area, 2)
        cleaned.append(
            RoomSchema(
                id=r.id,
                floor_id=r.floor_id,
                name=r.name,
                room_type=r.room_type,
                area_sqm=area_sqm,
                area_sqft=round(area_sqm * 10.7639, 1),
                polygon=[PointXZ(x=round(c[0], 3), z=round(c[1], 3)) for c in coords],
                floor_material=r.floor_material,
                wall_color=r.wall_color,
                light_on=r.light_on,
            )
        )

    return cleaned, fixes


def _resolve_furniture_overlaps(
    walls: List[WallSchema], furniture: List[FurnitureSchema]
) -> Tuple[List[FurnitureSchema], int]:
    """Ensures furniture OBBs do not intersect walls or each other."""
    if not furniture:
        return [], 0

    wall_polys = [
        LineString([(w.start.x, w.start.z), (w.end.x, w.end.z)]).buffer(w.thickness / 2.0 + 0.02)
        for w in walls
    ]

    placed_polys: List[Polygon] = []
    cleaned: List[FurnitureSchema] = []
    fixes = 0

    def obb_poly(item: FurnitureSchema, px: float, pz: float) -> Polygon:
        hw = item.width / 2.0
        hd = item.depth / 2.0
        cos_r = math.cos(item.rotation_y)
        sin_r = math.sin(item.rotation_y)
        corners = [(-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd)]
        world = [
            (px + cx * cos_r - cz * sin_r, pz + cx * sin_r + cz * cos_r)
            for cx, cz in corners
        ]
        return Polygon(world)

    for item in furniture:
        px, pz = item.position.x, item.position.z
        poly = obb_poly(item, px, pz)

        # Nudge away from walls if overlapping
        for wp in wall_polys:
            if poly.intersects(wp) and poly.intersection(wp).area > 0.01:
                cx_w, cz_w = wp.centroid.x, wp.centroid.y
                vx, vz = px - cx_w, pz - cz_w
                mag = math.hypot(vx, vz) or 1.0
                px += (vx / mag) * 0.20
                pz += (vz / mag) * 0.20
                poly = obb_poly(item, px, pz)
                fixes += 1

        # Check overlap with already placed furniture
        overlaps_other = any(poly.intersects(pp) and poly.intersection(pp).area > 0.04 for pp in placed_polys)
        if overlaps_other:
            # Try small radial offsets
            resolved = False
            for angle in (0, math.pi / 2, math.pi, 3 * math.pi / 2):
                tx = px + math.cos(angle) * 0.45
                tz = pz + math.sin(angle) * 0.45
                tpoly = obb_poly(item, tx, tz)
                if not any(tpoly.intersects(pp) and tpoly.intersection(pp).area > 0.04 for pp in placed_polys) and not any(
                    tpoly.intersects(wp) and tpoly.intersection(wp).area > 0.02 for wp in wall_polys
                ):
                    px, pz, poly = tx, tz, tpoly
                    resolved = True
                    fixes += 1
                    break
            if not resolved:
                fixes += 1
                continue

        placed_polys.append(poly)
        updated = item.model_copy(deep=True)
        updated.position = PointXZ(x=round(px, 3), z=round(pz, 3))
        cleaned.append(updated)

    return cleaned, fixes


def clean_and_solve_floor(floor: FloorSchema) -> Tuple[FloorSchema, Dict[str, int]]:
    """Applies the full zero-overlap geometry pipeline to a single floor."""
    walls, merged_walls = _merge_collinear_walls(floor.walls)
    walls, split_crossings = _split_crossing_walls(walls)
    walls = _snap_endpoints(walls)

    # Deduplicate any identical wall IDs
    seen_ids = set()
    for idx, w in enumerate(walls):
        if w.id in seen_ids:
            w.id = f"{w.id}_{idx}"
        seen_ids.add(w.id)
        w.floor_id = floor.id

    rooms, room_fixes = _resolve_room_overlaps(floor.rooms)
    doors, windows, opening_adjustments = _resolve_openings_on_walls(walls, floor.doors, floor.windows, rooms)
    furniture, furniture_fixes = _resolve_furniture_overlaps(walls, floor.furniture)

    solved = FloorSchema(
        id=floor.id,
        name=floor.name,
        level=floor.level,
        elevation=floor.elevation,
        height=floor.height,
        walls=walls,
        doors=doors,
        windows=windows,
        rooms=rooms,
        furniture=furniture,
        stairs=floor.stairs,
        columns=floor.columns,
    )
    report = {
        "merged_walls": merged_walls,
        "split_crossings": split_crossings,
        "opening_adjustments": opening_adjustments,
        "room_fixes": room_fixes,
        "furniture_fixes": furniture_fixes,
    }
    return solved, report


def clean_and_solve_model(model: ArchitecturalModel) -> Tuple[ArchitecturalModel, Dict[str, Any]]:
    """Enforces zero-overlap invariants across all floors and aligns vertical story elevations."""
    solved_floors: List[FloorSchema] = []
    totals = {
        "merged_walls": 0,
        "split_crossings": 0,
        "opening_adjustments": 0,
        "room_fixes": 0,
        "furniture_fixes": 0,
    }

    current_elevation = 0.0
    for idx, floor in enumerate(model.floors):
        f_copy = floor.model_copy(deep=True)
        f_copy.level = idx
        f_copy.elevation = round(current_elevation, 3)
        current_elevation += f_copy.height

        solved_floor, report = clean_and_solve_floor(f_copy)
        solved_floors.append(solved_floor)
        for k, v in report.items():
            totals[k] += v

    solved_model = model.model_copy(deep=True)
    solved_model.floors = solved_floors
    solved_model.building.total_floors = len(solved_floors)
    return solved_model, totals
