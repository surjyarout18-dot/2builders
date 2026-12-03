"""Door and window opening classifier from wall gaps, swing arcs, and room adjacency."""
import math
import numpy as np
from typing import List, Dict, Any, Tuple
from shapely.geometry import Point, Polygon


class OpeningDetector:
    """Classifies bridged wall gaps into doors vs windows using raw_dark pixels and room topology."""

    def classify_gaps(
        self,
        raw_dark: np.ndarray,
        walls: List[Dict[str, Any]],
        gaps: List[Dict[str, Any]],
        rooms: List[Dict[str, Any]] = None,
    ) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
        doors: List[Dict[str, Any]] = []
        windows: List[Dict[str, Any]] = []
        if not gaps:
            return doors, windows

        h, w = raw_dark.shape[:2]
        wall_map = {wall["id"]: wall for wall in walls}
        room_polys: List[Polygon] = []
        if rooms:
            for r in rooms:
                pts = r.get("polygon_px") or []
                if len(pts) >= 3:
                    poly = Polygon(pts)
                    if poly.is_valid and poly.area > 100:
                        room_polys.append(poly)

        for gap in gaps:
            host = wall_map.get(gap["wall_id"])
            if not host:
                continue
            cx, cy = gap["center"]
            gw = gap["width_px"]
            horiz = gap["horiz"]

            # Check if both sides of this wall gap lie inside room polygons (shared interior wall!)
            # If a gap connects two rooms (or lies inside rooms on both sides), it MUST be a door, never a window.
            probe = max(18.0, host["thickness_px"] * 1.8 + 10.0)
            if horiz:
                p_pos = Point(cx, cy + probe)
                p_neg = Point(cx, cy - probe)
            else:
                p_pos = Point(cx + probe, cy)
                p_neg = Point(cx - probe, cy)

            pos_in_room = any(rp.contains(p_pos) for rp in room_polys)
            neg_in_room = any(rp.contains(p_neg) for rp in room_polys)
            connects_rooms = pos_in_room and neg_in_room

            # Inspect perpendicular strip outside the wall thickness for door swing arc pixels
            reach = int(max(18, min(55, gw * 0.75)))
            half_span = int(max(8, gw * 0.42))
            wall_half = int(max(5, host["thickness_px"] / 2.0 + 3))

            side_pos = 0
            side_neg = 0
            if horiz:
                x0 = max(0, int(cx - half_span))
                x1 = min(w, int(cx + half_span))
                y_neg0, y_neg1 = max(0, int(cy - wall_half - reach)), max(0, int(cy - wall_half))
                y_pos0, y_pos1 = min(h, int(cy + wall_half)), min(h, int(cy + wall_half + reach))
                if x1 > x0 and y_neg1 > y_neg0:
                    side_neg = int(np.count_nonzero(raw_dark[y_neg0:y_neg1, x0:x1]))
                if x1 > x0 and y_pos1 > y_pos0:
                    side_pos = int(np.count_nonzero(raw_dark[y_pos0:y_pos1, x0:x1]))
            else:
                y0 = max(0, int(cy - half_span))
                y1 = min(h, int(cy + half_span))
                x_neg0, x_neg1 = max(0, int(cx - wall_half - reach)), max(0, int(cx - wall_half))
                x_pos0, x_pos1 = min(w, int(cx + wall_half)), min(w, int(cx + wall_half + reach))
                if y1 > y0 and x_neg1 > x_neg0:
                    side_neg = int(np.count_nonzero(raw_dark[y0:y1, x_neg0:x_neg1]))
                if y1 > y0 and x_pos1 > x_pos0:
                    side_pos = int(np.count_nonzero(raw_dark[y0:y1, x_pos0:x_pos1]))

            max_side = max(side_pos, side_neg)
            is_interior = host["wall_type"] == "interior" or connects_rooms

            if is_interior or max_side >= 35:
                if connects_rooms:
                    host["wall_type"] = "interior"
                doors.append({
                    "id": f"door_{len(doors) + 1:03d}",
                    "wall_id": host["id"],
                    "position": (cx, cy),
                    "width_px": gw,
                    "height_m": 2.10,
                    "swing_direction": "left" if side_neg >= side_pos else "right",
                    "door_type": "single",
                })
            else:
                windows.append({
                    "id": f"win_{len(windows) + 1:03d}",
                    "wall_id": host["id"],
                    "position": (cx, cy),
                    "width_px": gw,
                    "height_m": 1.35,
                    "sill_height_m": 0.85,
                    "window_type": "casement",
                })

        return doors, windows
