"""End-to-end 2D floor plan image to zero-overlap 3D house model pipeline."""
import uuid
from typing import Optional, List
from shapely.geometry import Polygon
from backend.app.schemas import (
    ArchitecturalModel, FloorSchema, WallSchema, DoorSchema, WindowSchema,
    RoomSchema, FurnitureSchema, PointXZ, ScaleCalibrationSchema, BuildingSchema
)
from backend.app.ai_engine.preprocessor import ImagePreprocessor
from backend.app.ai_engine.wall_detector import WallDetector
from backend.app.ai_engine.opening_detector import OpeningDetector
from backend.app.ai_engine.room_detector import RoomDetector
from backend.app.geometry_engine.overlap_solver import clean_and_solve_model


def _auto_stage_room_furniture(rooms: List[RoomSchema]) -> List[FurnitureSchema]:
    """Stages realistic multi-piece designer furniture ensembles inside discovered rooms."""
    staged: List[FurnitureSchema] = []
    for r in rooms:
        if len(r.polygon) < 3 or r.area_sqm < 2.2:
            continue
        poly = Polygon([(p.x, p.z) for p in r.polygon])
        if not poly.is_valid or poly.is_empty:
            continue
        rep = poly.representative_point()
        minx, minz, maxx, maxz = poly.bounds
        span_x = maxx - minx
        span_z = maxz - minz
        cx, cz = round(rep.x, 2), round(rep.y, 2)

        def _try_add(
            suffix: str,
            name: str,
            cat: str,
            preset: str,
            px: float,
            pz: float,
            w: float,
            d: float,
            h: float,
            color: str,
            rot: float = 0.0,
        ):
            from shapely.geometry import Point as ShpPt
            if poly.buffer(-0.25).contains(ShpPt(px, pz)):
                staged.append(
                    FurnitureSchema(
                        id=f"furn_{r.id}_{suffix}",
                        room_id=r.id,
                        name=name,
                        category=cat,
                        preset=preset,
                        position=PointXZ(x=round(px, 2), z=round(pz, 2)),
                        width=w,
                        depth=d,
                        height=h,
                        rotation_y=rot,
                        color=color,
                    )
                )

        if r.room_type == "living" and min(span_x, span_z) >= 2.3:
            _try_add("sofa", "3-Seat Sofa", "living", "sofa_3seat", cx, cz - 0.55, 2.0, 0.88, 0.82, "#D6CFC2")
            _try_add("coffee", "Coffee Table", "living", "coffee_table", cx, cz + 0.45, 1.1, 0.6, 0.42, "#8D6E63")
            if span_x >= 4.2:
                _try_add("chair", "Accent Chair", "living", "armchair", cx + 1.5, cz + 0.2, 0.88, 0.82, 0.78, "#94A3B8", 1.57)
                _try_add("plant", "Indoor Plant", "decor", "plant_pot", minx + 0.65, minz + 0.65, 0.52, 0.52, 1.1, "#15803D")
        elif r.room_type == "bedroom" and min(span_x, span_z) >= 2.2:
            _try_add("bed", "Queen Bed", "bedroom", "queen_bed", cx, cz, 1.6, 2.0, 0.92, "#E2D5C3")
            if span_x >= 3.4 or span_z >= 3.6:
                _try_add("wardrobe", "Wardrobe Closet", "bedroom", "wardrobe", minx + 0.65, maxz - 0.55, 1.45, 0.58, 2.0, "#8B5E3C")
        elif r.room_type == "kitchen" and min(span_x, span_z) >= 2.0:
            _try_add("counter", "Kitchen Counter", "kitchen", "kitchen_counter", cx, minz + 0.55, min(2.0, span_x * 0.65), 0.62, 0.9, "#E2E8F0")
            if span_z >= 3.0:
                _try_add("dining", "Dining Table", "dining", "dining_table", cx, cz + 0.45, 1.45, 0.88, 0.76, "#8B5E3C")
        elif r.room_type == "bathroom":
            _try_add("vanity", "Bath Vanity", "bathroom", "toilet_vanity", cx, minz + 0.5, min(1.0, span_x * 0.55), 0.52, 0.85, "#F1F5F9")
            if max(span_x, span_z) >= 2.3 and min(span_x, span_z) >= 1.5:
                _try_add("tub", "Bathtub", "bathroom", "bathtub", cx, maxz - 0.6, min(1.55, span_x * 0.65), 0.72, 0.56, "#E0F2FE")
        elif min(span_x, span_z) >= 1.9:
            _try_add("desk", "Study Desk", "office", "office_desk", cx, cz, 1.35, 0.7, 0.76, "#94A3B8")
    return staged


def process_floor_plan(
    image_bytes: bytes,
    scale_meters_per_pixel: float = 0.02,
    project_id: Optional[str] = None,
    project_name: str = "Converted Floor Plan House",
) -> ArchitecturalModel:
    """Runs CV wall/opening/room extraction aligned 1:1 with the uploaded image."""
    if not project_id:
        project_id = f"house_{uuid.uuid4().hex[:8]}"

    preprocessor = ImagePreprocessor()
    _, wall_candidate_mask, metadata = preprocessor.preprocess(image_bytes)

    resize_factor = float(metadata.get("resize_factor", 1.0)) or 1.0
    # Convert from resized pixel coordinates directly to original-image meters (0,0 = top-left of image!)
    effective_scale = scale_meters_per_pixel / resize_factor

    wall_detector = WallDetector()
    raw_walls, raw_gaps, clean_mask = wall_detector.detect_walls(wall_candidate_mask)

    room_detector = RoomDetector()
    raw_rooms = room_detector.detect_rooms_from_walls(raw_walls, effective_scale)
    if not raw_rooms:
        raw_rooms = room_detector.detect_rooms(clean_mask, effective_scale)

    opening_detector = OpeningDetector()
    raw_doors, raw_windows = opening_detector.classify_gaps(
        metadata["raw_dark"], raw_walls, raw_gaps, raw_rooms
    )

    walls = [
        WallSchema(
            id=w["id"],
            floor_id="floor_0",
            start=PointXZ(x=round(w["start"][0] * effective_scale, 3), z=round(w["start"][1] * effective_scale, 3)),
            end=PointXZ(x=round(w["end"][0] * effective_scale, 3), z=round(w["end"][1] * effective_scale, 3)),
            thickness=max(0.14, min(0.32, round(w["thickness_px"] * effective_scale, 2))),
            height=2.80,
            wall_type=w["wall_type"],
        )
        for w in raw_walls
    ]

    doors = [
        DoorSchema(
            id=d["id"],
            floor_id="floor_0",
            wall_id=d.get("wall_id"),
            position=PointXZ(x=round(d["position"][0] * effective_scale, 3), z=round(d["position"][1] * effective_scale, 3)),
            width=max(0.75, min(1.25 if d.get("door_type", "single") == "single" else 2.0, round(d["width_px"] * effective_scale, 2))),
            height=d["height_m"],
            swing_direction=d.get("swing_direction", "left"),
            door_type=d.get("door_type", "single"),
        )
        for d in raw_doors
    ]

    windows = [
        WindowSchema(
            id=win["id"],
            floor_id="floor_0",
            wall_id=win.get("wall_id"),
            position=PointXZ(x=round(win["position"][0] * effective_scale, 3), z=round(win["position"][1] * effective_scale, 3)),
            width=max(0.80, min(2.60, round(win["width_px"] * effective_scale, 2))),
            height=win["height_m"],
            sill_height=win["sill_height_m"],
            window_type=win.get("window_type", "casement"),
        )
        for win in raw_windows
    ]

    rooms = [
        RoomSchema(
            id=r["id"],
            floor_id="floor_0",
            name=r["name"],
            room_type=r["room_type"],
            area_sqm=r["area_sqm"],
            area_sqft=r["area_sqft"],
            polygon=[
                PointXZ(x=round(pt[0] * effective_scale, 3), z=round(pt[1] * effective_scale, 3))
                for pt in r["polygon_px"]
            ],
            floor_material=r["floor_material"],
            wall_color=r["wall_color"],
        )
        for r in raw_rooms
    ]

    furniture = _auto_stage_room_furniture(rooms)

    model = ArchitecturalModel(
        project_id=project_id,
        name=project_name,
        building=BuildingSchema(total_floors=1, default_height=2.80),
        calibration=ScaleCalibrationSchema(
            pixel_distance=100.0,
            real_meters=round(100.0 * scale_meters_per_pixel, 2),
            meters_per_pixel=scale_meters_per_pixel,
            is_calibrated=True,
        ),
        floors=[
            FloorSchema(
                id="floor_0",
                name="Ground Floor",
                level=0,
                elevation=0.0,
                height=2.80,
                walls=walls,
                doors=doors,
                windows=windows,
                rooms=rooms,
                furniture=furniture,
            )
        ],
        metadata={
            "image_dimensions": {
                "orig_width": metadata["orig_width"],
                "orig_height": metadata["orig_height"],
            }
        },
    )

    solved_model, report = clean_and_solve_model(model)
    solved_model.metadata["overlap_report"] = report
    return solved_model
