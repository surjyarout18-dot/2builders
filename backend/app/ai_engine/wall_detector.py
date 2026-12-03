"""
Vector Wall Extraction Engine for 2D Floor Plans.
Extracts clean rectilinear & diagonal wall centerlines, preserves short corner/window piers
while bridging door/window gaps into continuous architectural walls, keeps H/V orthogonality,
snaps corners & T-junctions cleanly, and records valid opening gaps.
"""
import math
import cv2
import numpy as np
from typing import List, Dict, Any, Tuple


class WallDetector:
    def __init__(
        self,
        min_wall_length_px: int = 18,
        min_pier_px: int = 10,
        max_opening_gap_px: float = 140.0,
        max_recorded_opening_px: float = 92.0,
    ):
        self.min_wall_length_px = min_wall_length_px
        self.min_pier_px = min_pier_px
        self.max_opening_gap_px = max_opening_gap_px
        self.max_recorded_opening_px = max_recorded_opening_px

    def detect_walls(
        self, wall_mask: np.ndarray
    ) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], np.ndarray]:
        """
        Returns:
          - walls: list of clean, gap-bridged, endpoint-snapped wall dicts
          - bridged_gaps: list of opening gap dicts (door/window candidates)
          - clean_mask: morphological wall mask
        """
        h, w = wall_mask.shape[:2]
        # Isolate pure long H/V walls first, subtract orthogonal walls to recover short 8-20px corner/window piers safely
        k_strict = max(24, min(h, w) // 32)
        strict_h = cv2.morphologyEx(wall_mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (k_strict, 1)))
        strict_v = cv2.morphologyEx(wall_mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (1, k_strict)))

        v_cut = cv2.dilate(cv2.subtract(strict_v, strict_h), cv2.getStructuringElement(cv2.MORPH_RECT, (3, 1)))
        h_cut = cv2.dilate(cv2.subtract(strict_h, strict_v), cv2.getStructuringElement(cv2.MORPH_RECT, (1, 3)))

        k_pier = 8
        h_mask = cv2.bitwise_or(
            strict_h,
            cv2.morphologyEx(cv2.subtract(wall_mask, v_cut), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (k_pier, 1))),
        )
        v_mask = cv2.bitwise_or(
            strict_v,
            cv2.morphologyEx(cv2.subtract(wall_mask, h_cut), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (1, k_pier))),
        )
        # Re-open strictly slightly above max wall thickness to prevent any orthogonal T-bridge component chaining
        k_len = max(20, min(h, w) // 40)
        h_clean = cv2.morphologyEx(h_mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (k_pier, 1)))
        v_clean = cv2.morphologyEx(v_mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (1, k_pier)))

        hm, hg = self._extract_and_bridge_axis(cv2.subtract(h_clean, v_cut), horiz=True)
        vm, vg = self._extract_and_bridge_axis(cv2.subtract(v_clean, h_cut), horiz=False)

        raw_walls: List[Dict[str, Any]] = []
        for idx, (horiz, pos, s, e, thick) in enumerate(hm + vm):
            if horiz:
                x1, y1, x2, y2 = s, pos, e, pos
            else:
                x1, y1, x2, y2 = pos, s, pos, e
            raw_walls.append({
                "id": f"wall_{idx + 1:03d}",
                "start": [x1, y1],
                "end": [x2, y2],
                "thickness_px": max(5.0, min(22.0, thick)),
                "horiz": horiz,
            })

        # Fallback to HoughLinesP for diagonal or sketch/tilted walls not covered by H/V strips
        hv_dilated = cv2.dilate(cv2.bitwise_or(h_mask, v_mask), cv2.getStructuringElement(cv2.MORPH_RECT, (7, 7)))
        diag_rem = cv2.subtract(wall_mask, hv_dilated)
        if np.count_nonzero(diag_rem) > 0.0018 * h * w:
            lines = cv2.HoughLinesP(
                diag_rem, 1, np.pi / 180, threshold=24, minLineLength=max(26, k_len), maxLineGap=16
            )
            if lines is not None:
                for line in lines:
                    x1, y1, x2, y2 = [float(v) for v in line.flatten()[:4]]
                    ang = abs(math.degrees(math.atan2(y2 - y1, x2 - x1))) % 180
                    if 8 < ang < 82 or 98 < ang < 172:
                        raw_walls.append({
                            "id": f"wall_{len(raw_walls) + 1:03d}",
                            "start": [x1, y1],
                            "end": [x2, y2],
                            "thickness_px": 7.0,
                            "horiz": None,
                        })

        # Snap wall endpoints cleanly to nearby corners & perpendicular T-junctions without bending axis alignment
        self._snap_corners_and_t_junctions(raw_walls, snap_px=22.0)

        # Classify exterior vs interior using outer bounding box of the floor plan
        all_x = [p for rw in raw_walls for p in (rw["start"][0], rw["end"][0])]
        all_y = [p for rw in raw_walls for p in (rw["start"][1], rw["end"][1])]
        min_x, max_x = (min(all_x), max(all_x)) if all_x else (0.0, float(w))
        min_y, max_y = (min(all_y), max(all_y)) if all_y else (0.0, float(h))

        walls_out: List[Dict[str, Any]] = []
        for rw in raw_walls:
            sx, sy = rw["start"]
            ex, ey = rw["end"]
            if math.hypot(ex - sx, ey - sy) < self.min_wall_length_px:
                continue
            on_outer = (
                abs(sx - min_x) < 20 or abs(ex - max_x) < 20 or
                abs(sy - min_y) < 20 or abs(ey - max_y) < 20
            )
            is_ext = on_outer or rw["thickness_px"] >= 8.0
            walls_out.append({
                "id": rw["id"],
                "start": (sx, sy),
                "end": (ex, ey),
                "thickness_px": rw["thickness_px"],
                "wall_type": "exterior" if is_ext else "interior",
            })

        # Format bridged gaps and attach nearest host wall id
        gaps_out: List[Dict[str, Any]] = []
        for horiz, pos, g_start, g_end, g_len in hg + vg:
            cx = (g_start + g_end) / 2.0 if horiz else pos
            cy = pos if horiz else (g_start + g_end) / 2.0
            host_id = self._find_host_wall(cx, cy, walls_out)
            if host_id:
                gaps_out.append({
                    "wall_id": host_id,
                    "horiz": horiz,
                    "center": (cx, cy),
                    "width_px": g_len,
                })

        return walls_out, gaps_out, cv2.bitwise_or(h_mask, v_mask)

    def _extract_and_bridge_axis(
        self, mask: np.ndarray, horiz: bool
    ) -> Tuple[List[Tuple[bool, float, float, float, float]], List[Tuple[bool, float, float, float, float]]]:
        n, _, stats, _ = cv2.connectedComponentsWithStats(mask)
        raw: List[Tuple[float, float, float, float]] = []
        for i in range(1, n):
            x, y, cw, ch, _ = stats[i]
            if horiz and cw >= self.min_pier_px and ch <= 32:
                raw.append((float(x), y + ch / 2.0, float(x + cw), float(ch)))
            elif not horiz and ch >= self.min_pier_px and cw <= 32:
                raw.append((float(y), x + cw / 2.0, float(y + ch), float(cw)))

        raw.sort(key=lambda s: (s[1], s[0]))
        groups: List[List[Tuple[float, float, float, float]]] = []
        for seg in raw:
            placed = False
            for g in groups:
                if abs(g[0][1] - seg[1]) <= 9.0:
                    g.append(seg)
                    placed = True
                    break
            if not placed:
                groups.append([seg])

        merged: List[Tuple[bool, float, float, float, float]] = []
        gaps: List[Tuple[bool, float, float, float, float]] = []

        # Drop tightly packed staircase tread clusters (4+ parallel thin groups within <= 16px pitch)
        filtered_groups: List[List[Tuple[float, float, float, float]]] = []
        idx = 0
        while idx < len(groups):
            run_end = idx
            while run_end + 1 < len(groups):
                p_cur = groups[run_end][0][1]
                p_nxt = groups[run_end + 1][0][1]
                t_cur = max(s[3] for s in groups[run_end])
                t_nxt = max(s[3] for s in groups[run_end + 1])
                if (p_nxt - p_cur) <= 16.0 and t_cur <= 4.5 and t_nxt <= 4.5:
                    run_end += 1
                else:
                    break
            if run_end - idx + 1 >= 4:
                idx = run_end + 1
                continue
            filtered_groups.append(groups[idx])
            idx += 1

        for g in filtered_groups:
            g.sort(key=lambda s: s[0])
            # Prefer weighted centerline by segment length so tiny piers don't pull long wall axes off-line
            total_w = sum(max(1.0, s[2] - s[0]) for s in g)
            pos = sum(s[1] * max(1.0, s[2] - s[0]) for s in g) / total_w

            cur_s, _, cur_e, cur_t = g[0]
            for s, _, e, t in g[1:]:
                gap = s - cur_e
                if -8.0 <= gap <= self.max_opening_gap_px:
                    if 16.0 <= gap <= self.max_recorded_opening_px:
                        gaps.append((horiz, pos, cur_e, s, gap))
                    cur_e = max(cur_e, e)
                    cur_t = max(cur_t, t)
                else:
                    if (cur_e - cur_s) >= self.min_wall_length_px:
                        merged.append((horiz, pos, cur_s, cur_e, cur_t))
                    cur_s, cur_e, cur_t = s, e, t
            if (cur_e - cur_s) >= self.min_wall_length_px:
                merged.append((horiz, pos, cur_s, cur_e, cur_t))

        return merged, gaps

    def _snap_corners_and_t_junctions(self, walls: List[Dict[str, Any]], snap_px: float = 22.0) -> None:
        # 1. Snap free endpoints onto perpendicular T-junction walls first while preserving H/V orthogonality
        for idx, w in enumerate(walls):
            for key in ("start", "end"):
                px, py = w[key]
                best_d = snap_px
                best_pt = None
                for j, other in enumerate(walls):
                    if j == idx:
                        continue
                    ox1, oy1 = other["start"]
                    ox2, oy2 = other["end"]
                    dx, dy = ox2 - ox1, oy2 - oy1
                    lsq = dx * dx + dy * dy
                    if lsq < 1e-4:
                        continue
                    t = ((px - ox1) * dx + (py - oy1) * dy) / lsq
                    seg_len = math.sqrt(lsq)
                    ext = snap_px / seg_len
                    if -ext <= t <= 1.0 + ext:
                        tc = max(0.0, min(1.0, t))
                        qx, qy = ox1 + tc * dx, oy1 + tc * dy
                        d = math.hypot(px - qx, py - qy)
                        if d < best_d:
                            best_d = d
                            best_pt = (qx, qy)
                if best_pt is not None:
                    # Keep H/V walls strictly axis-aligned when extension only needs longitudinal reach
                    if w["horiz"] is True and abs(best_pt[1] - py) <= 12.0:
                        w[key][0] = best_pt[0]
                    elif w["horiz"] is False and abs(best_pt[0] - px) <= 12.0:
                        w[key][1] = best_pt[1]
                    else:
                        w[key][0], w[key][1] = best_pt

        # 2. Snap nearby corners together cleanly along H/V coordinates
        for i in range(len(walls)):
            for k1 in ("start", "end"):
                for j in range(i + 1, len(walls)):
                    for k2 in ("start", "end"):
                        p1, p2 = walls[i][k1], walls[j][k2]
                        if math.hypot(p1[0] - p2[0], p1[1] - p2[1]) <= snap_px:
                            ax = (p1[0] + p2[0]) / 2.0
                            ay = (p1[1] + p2[1]) / 2.0
                            if walls[i]["horiz"] is True and walls[j]["horiz"] is False:
                                ax, ay = p2[0], p1[1]
                            elif walls[i]["horiz"] is False and walls[j]["horiz"] is True:
                                ax, ay = p1[0], p2[1]
                            p1[0], p1[1] = ax, ay
                            p2[0], p2[1] = ax, ay

    def _find_host_wall(self, cx: float, cy: float, walls: List[Dict[str, Any]]) -> str:
        best_id = ""
        best_d = 20.0
        for w in walls:
            x1, y1 = w["start"]
            x2, y2 = w["end"]
            dx, dy = x2 - x1, y2 - y1
            lsq = dx * dx + dy * dy
            if lsq < 1e-4:
                continue
            t = max(0.0, min(1.0, ((cx - x1) * dx + (cy - y1) * dy) / lsq))
            d = math.hypot(cx - (x1 + t * dx), cy - (y1 + t * dy))
            if d < best_d:
                best_d = d
                best_id = w["id"]
        return best_id
