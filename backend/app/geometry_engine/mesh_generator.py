"""
Parametric 3D Mesh Generator for 2builders.
Produces watertight, zero-overlap wall, floor, and opening meshes for export and preview.
"""
import math
from typing import List, Dict, Any, Tuple
from shapely.geometry import Polygon
from shapely.ops import triangulate
from backend.app.schemas import WallSchema, DoorSchema, WindowSchema, RoomSchema
from backend.app.geometry_engine.overlap_solver import compute_wall_trim


def _add_box(
    vertices: List[List[float]],
    normals: List[List[float]],
    uvs: List[List[float]],
    indices: List[int],
    p_start: Tuple[float, float],
    p_end: Tuple[float, float],
    y0: float,
    y1: float,
    half_t: float,
    nx: float,
    nz: float,
) -> None:
    """Appends an oriented 3D rectangular prism with outward normals and UVs."""
    if y1 <= y0 + 1e-4:
        return
    sx, sz = p_start
    ex, ez = p_end
    seg_len = math.hypot(ex - sx, ez - sz)
    if seg_len < 1e-4:
        return
    ux, uz = (ex - sx) / seg_len, (ez - sz) / seg_len
    h = y1 - y0

    # 8 corners: front (+n), back (-n)
    fbl = [sx + nx * half_t, y0, sz + nz * half_t]
    fbr = [ex + nx * half_t, y0, ez + nz * half_t]
    ftr = [ex + nx * half_t, y1, ez + nz * half_t]
    ftl = [sx + nx * half_t, y1, sz + nz * half_t]

    bbl = [sx - nx * half_t, y0, sz - nz * half_t]
    bbr = [ex - nx * half_t, y0, ez - nz * half_t]
    btr = [ex - nx * half_t, y1, ez - nz * half_t]
    btl = [sx - nx * half_t, y1, sz - nz * half_t]

    faces = [
        ([fbl, fbr, ftr, ftl], [nx, 0.0, nz], seg_len, h),       # Front
        ([bbr, bbl, btl, btr], [-nx, 0.0, -nz], seg_len, h),     # Back
        ([ftl, ftr, btr, btl], [0.0, 1.0, 0.0], seg_len, half_t * 2),  # Top
        ([bbl, bbr, fbr, fbl], [0.0, -1.0, 0.0], seg_len, half_t * 2), # Bottom
        ([bbl, fbl, ftl, btl], [-ux, 0.0, -uz], half_t * 2, h),  # Left cap
        ([fbr, bbr, btr, ftr], [ux, 0.0, uz], half_t * 2, h),    # Right cap
    ]

    for quad, norm, u_scale, v_scale in faces:
        base = len(vertices)
        vertices.extend(quad)
        normals.extend([norm] * 4)
        uvs.extend([[0.0, 0.0], [u_scale, 0.0], [u_scale, v_scale], [0.0, v_scale]])
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])


class MeshGenerator:
    """Generates non-overlapping 3D building meshes from canonical schemas."""

    def generate_wall_mesh(
        self,
        wall: WallSchema,
        doors: List[DoorSchema] = None,
        windows: List[WindowSchema] = None,
        all_walls: List[WallSchema] = None,
        elevation: float = 0.0,
    ) -> Dict[str, Any]:
        doors = doors or []
        windows = windows or []
        all_walls = all_walls or [wall]

        x1, z1 = wall.start.x, wall.start.z
        x2, z2 = wall.end.x, wall.end.z
        dx, dz = x2 - x1, z2 - z1
        wall_len = math.hypot(dx, dz)
        if wall_len < 0.02:
            return {"vertices": [], "normals": [], "uvs": [], "indices": []}

        ux, uz = dx / wall_len, dz / wall_len
        nx, nz = -uz, ux
        half_t = wall.thickness / 2.0
        wall_h = wall.height

        s_min, s_max = compute_wall_trim(wall, all_walls)

        # Collect and clamp hosted openings along [s_min, s_max]
        openings: List[Dict[str, float]] = []
        for d in doors:
            if d.wall_id == wall.id:
                s = (d.position.x - x1) * ux + (d.position.z - z1) * uz
                os = max(s_min + 0.04, s - d.width / 2.0)
                oe = min(s_max - 0.04, s + d.width / 2.0)
                if oe > os + 0.05:
                    openings.append({"start": os, "end": oe, "bottom": 0.0, "top": min(wall_h, d.height)})

        for win in windows:
            if win.wall_id == wall.id:
                s = (win.position.x - x1) * ux + (win.position.z - z1) * uz
                os = max(s_min + 0.04, s - win.width / 2.0)
                oe = min(s_max - 0.04, s + win.width / 2.0)
                if oe > os + 0.05:
                    openings.append({
                        "start": os,
                        "end": oe,
                        "bottom": max(0.0, win.sill_height),
                        "top": min(wall_h, win.sill_height + win.height),
                    })

        # Sort & resolve any tiny residual overlap before slicing
        openings.sort(key=lambda o: o["start"])
        clean_openings: List[Dict[str, float]] = []
        cursor = s_min
        for op in openings:
            os = max(op["start"], cursor)
            oe = op["end"]
            if oe > os + 0.05:
                clean_openings.append({**op, "start": os, "end": oe})
                cursor = oe

        vertices: List[List[float]] = []
        normals: List[List[float]] = []
        uvs: List[List[float]] = []
        indices: List[int] = []

        def pt(s: float) -> Tuple[float, float]:
            return (x1 + ux * s, z1 + uz * s)

        cur = s_min
        for op in clean_openings:
            if op["start"] > cur + 0.01:
                _add_box(vertices, normals, uvs, indices, pt(cur), pt(op["start"]), elevation, elevation + wall_h, half_t, nx, nz)
            if op["bottom"] > 0.01:
                _add_box(vertices, normals, uvs, indices, pt(op["start"]), pt(op["end"]), elevation, elevation + op["bottom"], half_t, nx, nz)
            if op["top"] < wall_h - 0.01:
                _add_box(vertices, normals, uvs, indices, pt(op["start"]), pt(op["end"]), elevation + op["top"], elevation + wall_h, half_t, nx, nz)
            cur = op["end"]

        if cur < s_max - 0.01:
            _add_box(vertices, normals, uvs, indices, pt(cur), pt(s_max), elevation, elevation + wall_h, half_t, nx, nz)

        return {"vertices": vertices, "normals": normals, "uvs": uvs, "indices": indices}

    def generate_room_floor_mesh(self, room: RoomSchema, elevation: float = 0.0) -> Dict[str, Any]:
        """Triangulates a room polygon into a horizontal 3D floor slab mesh."""
        if len(room.polygon) < 3:
            return {"vertices": [], "normals": [], "uvs": [], "indices": []}

        poly = Polygon([(p.x, p.z) for p in room.polygon])
        if not poly.is_valid:
            poly = poly.buffer(0)
        if poly.is_empty or poly.area < 0.05:
            return {"vertices": [], "normals": [], "uvs": [], "indices": []}

        vertices: List[List[float]] = []
        normals: List[List[float]] = []
        uvs: List[List[float]] = []
        indices: List[int] = []

        for tri in triangulate(poly):
            if not poly.contains(tri.representative_point()):
                continue
            coords = list(tri.exterior.coords)[:3]
            if len(coords) < 3:
                continue
            # Ensure upward normal (+Y)
            ax, az = coords[0]
            bx, bz = coords[1]
            cx, cz = coords[2]
            cross_y = (bz - az) * (cx - ax) - (bx - ax) * (cz - az)
            if cross_y < 0:
                coords = [coords[0], coords[2], coords[1]]
            base = len(vertices)
            for px, pz in coords:
                vertices.append([px, elevation + 0.01, pz])
                normals.append([0.0, 1.0, 0.0])
                uvs.append([px, pz])
            indices.extend([base, base + 1, base + 2])

        return {"vertices": vertices, "normals": normals, "uvs": uvs, "indices": indices}
