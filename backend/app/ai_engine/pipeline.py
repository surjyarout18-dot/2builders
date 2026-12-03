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
    """Places starter furniture in discovered rooms based on room type & polygon size."""
    staged: List[FurnitureSchema] = []
    for r in rooms:
        if len(r.polygon) < 3 or r.area_sqm < 4.5:
            continue
        poly = Polygon([(p.x, p.z) for p in r.polygon])
        if not poly.is_valid or poly.is_empty:
            continue
        rep = poly.representative_point()
        minx, minz, maxx, maxz = poly.bounds
        span_x = maxx - minx
        span_z = maxz - minz
        if min(span_x, span_z) < 2.2:
            continue

        if r.room_type == "living":
            staged.append(
                FurnitureSchema(
                    id=f"furn_{r.id}",
                    room_id=r.id,
                    name="Living Sofa",
                    category="living",
                    preset="sofa_3seat",
                    position=PointXZ(x=round(rep.x, 2), z=round(rep.y, 2)),
                    width=2.0,
                    depth=0.9,
                    height=0.82,
                    color="#3B82F6",
                )
            )
        elif r.room_type == "bedroom":
            staged.append(
                FurnitureSchema(
                    id=f"furn_{r.id}",
                    room_id=r.id,
                    name="Queen Bed",
                    category="bedroom",
                    preset="queen_bed",
                    position=PointXZ(x=round(rep.x, 2), z=round(rep.y, 2)),
                    width=1.6,
                    depth=2.0,
                    height=0.92,
                    color="#CBD5E1",
                )
            )
        elif r.room_type == "kitchen":
            staged.append(
                FurnitureSchema(
                    id=f"furn_{r.id}",
                    room_id=r.id,
                    name="Dining Table",
                    category="dining",
                    preset="dining_table",
                    position=PointXZ(x=round(rep.x, 2), z=round(rep.y, 2)),
                    width=1.5,
                    depth=0.9,
                    height=0.76,
                    color="#92400E",
                )
            )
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
            width=max(0.75, min(1.60, round(d["width_px"] * effective_scale, 2))),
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
