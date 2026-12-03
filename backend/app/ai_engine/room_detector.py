"""Topological & morphological room boundary detector."""
import math
import cv2
import numpy as np
from typing import List, Dict, Any
from shapely.geometry import LineString
from shapely.ops import polygonize, unary_union


_ROOM_PRESETS = [
    ("Living Room", "living", "hardwood_oak"),
    ("Master Suite", "bedroom", "parquet_herringbone"),
    ("Bedroom 1", "bedroom", "hardwood_oak"),
    ("Bedroom 2", "bedroom", "carpet_plush"),
    ("Kitchen & Dining", "kitchen", "tile_slate"),
    ("Bathroom", "bathroom", "tile_marble"),
    ("Closet / Utility", "utility", "hardwood_oak"),
]


class RoomDetector:
    """Discovers enclosed rooms from gap-bridged wall graphs using Shapely unary_union + polygonize."""

    def detect_rooms_from_walls(
        self, walls: List[Dict[str, Any]], scale_m_per_px: float
    ) -> List[Dict[str, Any]]:
        if len(walls) < 3:
            return []

        # Extend each wall slightly (14px) inside topology graph to close tiny corner miter gaps
        lines = []
        for w in walls:
            x1, y1 = w["start"]
            x2, y2 = w["end"]
            dx, dy = x2 - x1, y2 - y1
            seg_len = math.hypot(dx, dy)
            if seg_len < 1e-3:
                continue
            ux, uy = dx / seg_len, dy / seg_len
            ext = min(16.0, seg_len * 0.25)
            lines.append(LineString([(x1 - ux * ext, y1 - uy * ext), (x2 + ux * ext, y2 + uy * ext)]))

        noded = unary_union(lines)
        polys = list(polygonize(noded))

        rooms: List[Dict[str, Any]] = []
        for poly in sorted(polys, key=lambda p: p.area, reverse=True):
            area_sqm = round(poly.area * (scale_m_per_px ** 2), 2)
            if area_sqm < 1.2 or area_sqm > 350.0:
                continue
            idx = len(rooms)
            if area_sqm < 3.6:
                name, rtype, mat = f"WIC / Bath {idx + 1}", "bathroom", "tile_marble"
            elif area_sqm < 8.5 and idx >= 2:
                name, rtype, mat = f"Bathroom {idx + 1}", "bathroom", "tile_marble"
            else:
                name, rtype, mat = _ROOM_PRESETS[idx % len(_ROOM_PRESETS)]
                if idx >= len(_ROOM_PRESETS):
                    name = f"Room {idx + 1}"

            coords = list(poly.exterior.coords)[:-1]
            rooms.append({
                "id": f"room_{idx + 1:03d}",
                "name": name,
                "room_type": rtype,
                "area_sqm": area_sqm,
                "area_sqft": round(area_sqm * 10.7639, 1),
                "polygon_px": coords,
                "floor_material": mat,
                "wall_color": "#F8FAFC",
            })
        return rooms

    def detect_rooms(self, wall_mask: np.ndarray, scale_m_per_px: float) -> List[Dict[str, Any]]:
        """Raster fallback for disconnected wall graphs."""
        h, w = wall_mask.shape[:2]
        closed = cv2.dilate(wall_mask, cv2.getStructuringElement(cv2.MORPH_RECT, (9, 9)))
        inv = cv2.bitwise_not(closed)
        num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(inv)

        rooms: List[Dict[str, Any]] = []
        for lbl in range(1, num_labels):
            x, y, bw, bh, area_px = stats[lbl]
            if x <= 1 or y <= 1 or x + bw >= w - 1 or y + bh >= h - 1:
                continue
            area_sqm = round(area_px * (scale_m_per_px ** 2), 2)
            if area_sqm < 1.5 or area_sqm > 350.0:
                continue
            comp_mask = np.uint8(labels == lbl) * 255
            cnts, _ = cv2.findContours(comp_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            if not cnts:
                continue
            approx = cv2.approxPolyDP(cnts[0], 4.0, True)
            pts = [(float(pt[0][0]), float(pt[0][1])) for pt in approx]
            if len(pts) < 3:
                continue
            idx = len(rooms)
            name, rtype, mat = _ROOM_PRESETS[idx % len(_ROOM_PRESETS)]
            rooms.append({
                "id": f"room_{idx + 1:03d}",
                "name": name,
                "room_type": rtype,
                "area_sqm": area_sqm,
                "area_sqft": round(area_sqm * 10.7639, 1),
                "polygon_px": pts,
                "floor_material": mat,
                "wall_color": "#F8FAFC",
            })
        return rooms
