"""
Parametric House Plan Generator for 3BHK, 4BHK, 5BHK, and Luxury Villas.
All layouts default to imperial (ft), flat roof architecture, and pass through
the Zero-Overlap Geometry Solver.
"""
import uuid
from typing import List, Dict, Any
from backend.app.schemas import (
    ArchitecturalModel, FloorSchema, WallSchema, DoorSchema, WindowSchema,
    RoomSchema, FurnitureSchema, StairSchema, PointXZ, BuildingSchema, RoofSchema, SiteSchema
)
from backend.app.geometry_engine.overlap_solver import clean_and_solve_model


HOUSE_PRESET_SPECS: List[Dict[str, Any]] = [
    {
        "id": "3bhk",
        "title": "3BHK Modern Home",
        "subtitle": "3 Bedrooms · 2 Baths · Living & Kitchen",
        "bedrooms": 3,
        "bathrooms": 2,
        "floors": 1,
        "area_sqft": 1480,
        "roof_type": "flat",
    },
    {
        "id": "4bhk",
        "title": "4BHK Family Residence",
        "subtitle": "4 Bedrooms · 3 Baths · Dining & Study",
        "bedrooms": 4,
        "bathrooms": 3,
        "floors": 1,
        "area_sqft": 2050,
        "roof_type": "flat",
    },
    {
        "id": "5bhk",
        "title": "5BHK Grand 2-Story",
        "subtitle": "5 Bedrooms · 4 Baths · Upper Lounge",
        "bedrooms": 5,
        "bathrooms": 4,
        "floors": 2,
        "area_sqft": 2950,
        "roof_type": "flat",
    },
    {
        "id": "villa_courtyard",
        "title": "Courtyard Luxury Villa",
        "subtitle": "3 Suites · Great Room · Kitchen Island",
        "bedrooms": 3,
        "bathrooms": 3,
        "floors": 1,
        "area_sqft": 2250,
        "roof_type": "flat",
    },
    {
        "id": "villa_estate",
        "title": "2-Story Estate Villa",
        "subtitle": "4 Suites · Double Lounge · Terrace",
        "bedrooms": 4,
        "bathrooms": 4,
        "floors": 2,
        "area_sqft": 3400,
        "roof_type": "flat",
    },
]


def build_house_plan(
    preset_id: str = "3bhk",
    name: str = "3BHK Modern Home",
    target_area_sqm: float = 138.0,
    bedrooms_count: int = 3,
    floors_count: int = 1,
    roof_type: str = "flat",
    style: str = "modern",
) -> ArchitecturalModel:
    """Builds a clean multi-room zero-overlap 3BHK / 4BHK / 5BHK / Villa plan."""
    is_villa = "villa" in preset_id.lower()
    if preset_id == "5bhk" or preset_id == "villa_estate":
        floors_count = max(2, floors_count)

    per_floor_sqm = max(75.0, target_area_sqm / max(1, floors_count))
    w = round(max(10.5, min(18.0, (per_floor_sqm * 1.28) ** 0.5)), 2)
    d = round(max(8.5, min(14.5, per_floor_sqm / w)), 2)

    split_x = round(w * 0.50, 2)
    mid_z = round(d * 0.50, 2)
    bath_z = round(d * 0.65, 2)
    bath_x = round(split_x * 0.55, 2)

    ext_mat = "stucco_white" if style in ("modern", "villa") else "timber_cladding"
    floor_main = "parquet_herringbone" if is_villa else "hardwood_oak"

    walls: List[WallSchema] = [
        WallSchema(id="w_n", start=PointXZ(x=0, z=0), end=PointXZ(x=w, z=0), thickness=0.24, wall_type="exterior", material_ext=ext_mat),
        WallSchema(id="w_e", start=PointXZ(x=w, z=0), end=PointXZ(x=w, z=d), thickness=0.24, wall_type="exterior", material_ext=ext_mat),
        WallSchema(id="w_s", start=PointXZ(x=w, z=d), end=PointXZ(x=0, z=d), thickness=0.24, wall_type="exterior", material_ext=ext_mat),
        WallSchema(id="w_w", start=PointXZ(x=0, z=d), end=PointXZ(x=0, z=0), thickness=0.24, wall_type="exterior", material_ext=ext_mat),
        WallSchema(id="w_spine", start=PointXZ(x=split_x, z=0), end=PointXZ(x=split_x, z=d), thickness=0.15, wall_type="interior"),
        WallSchema(id="w_bath_h", start=PointXZ(x=0, z=bath_z), end=PointXZ(x=bath_x, z=bath_z), thickness=0.14, wall_type="interior"),
        WallSchema(id="w_bath_v", start=PointXZ(x=bath_x, z=bath_z), end=PointXZ(x=bath_x, z=d), thickness=0.14, wall_type="interior"),
    ]

    doors: List[DoorSchema] = [
        DoorSchema(id="d_entry", wall_id="w_s", position=PointXZ(x=round((bath_x + split_x) / 2, 2), z=d), width=1.05),
        DoorSchema(id="d_bath1", wall_id="w_bath_h", position=PointXZ(x=round(bath_x * 0.5, 2), z=bath_z), width=0.80),
    ]

    windows: List[WindowSchema] = [
        WindowSchema(id="win_liv_w", wall_id="w_w", position=PointXZ(x=0, z=round(bath_z * 0.45, 2)), width=1.9),
        WindowSchema(id="win_liv_n", wall_id="w_n", position=PointXZ(x=round(split_x * 0.5, 2), z=0), width=1.8),
    ]

    rooms: List[RoomSchema] = [
        RoomSchema(
            id="rm_living",
            name="Great Room & Kitchen" if is_villa else "Living & Kitchen",
            room_type="living",
            polygon=[
                PointXZ(x=0, z=0), PointXZ(x=split_x, z=0), PointXZ(x=split_x, z=d),
                PointXZ(x=bath_x, z=d), PointXZ(x=bath_x, z=bath_z), PointXZ(x=0, z=bath_z),
            ],
            floor_material=floor_main,
            light_on=True,
        ),
        RoomSchema(
            id="rm_bath_1",
            name="Common Bath",
            room_type="bathroom",
            polygon=[PointXZ(x=0, z=bath_z), PointXZ(x=bath_x, z=bath_z), PointXZ(x=bath_x, z=d), PointXZ(x=0, z=d)],
            floor_material="tile_marble",
            light_on=True,
        ),
    ]

    furniture: List[FurnitureSchema] = [
        FurnitureSchema(id="f_sofa", name="Living Sofa", category="living", preset="sofa_3seat", position=PointXZ(x=round(split_x * 0.35, 2), z=round(bath_z * 0.42, 2)), width=2.1, depth=0.9, height=0.82, color="#3B82F6"),
        FurnitureSchema(id="f_kitchen", name="Kitchen Counter", category="kitchen", preset="kitchen_counter", position=PointXZ(x=round(split_x * 0.35, 2), z=0.65), width=2.2, depth=0.65, height=0.9, color="#E2E8F0"),
        FurnitureSchema(id="f_vanity", name="Bath Vanity", category="bathroom", preset="toilet_vanity", position=PointXZ(x=round(bath_x * 0.45, 2), z=round((bath_z + d) * 0.55, 2)), width=1.0, depth=0.55, height=0.85, color="#F1F5F9"),
    ]

    # Partition right wing into 2 or 3 ground-floor bedrooms depending on BHK count
    gf_beds = min(3, bedrooms_count) if floors_count >= 2 else min(4, max(2, bedrooms_count))
    if gf_beds == 2:
        walls.append(WallSchema(id="w_bdiv1", start=PointXZ(x=split_x, z=mid_z), end=PointXZ(x=w, z=mid_z), thickness=0.14, wall_type="interior"))
        doors.append(DoorSchema(id="d_bed1", wall_id="w_spine", position=PointXZ(x=split_x, z=round(mid_z * 0.5, 2)), width=0.9))
        doors.append(DoorSchema(id="d_bed2", wall_id="w_spine", position=PointXZ(x=split_x, z=round((mid_z + d) / 2, 2)), width=0.9, swing_direction="right"))
        windows.append(WindowSchema(id="win_b1", wall_id="w_e", position=PointXZ(x=w, z=round(mid_z * 0.5, 2)), width=1.5))
        windows.append(WindowSchema(id="win_b2", wall_id="w_e", position=PointXZ(x=w, z=round((mid_z + d) / 2, 2)), width=1.5))
        rooms.append(RoomSchema(id="rm_bed1", name="Master Bedroom", room_type="bedroom", polygon=[PointXZ(x=split_x, z=0), PointXZ(x=w, z=0), PointXZ(x=w, z=mid_z), PointXZ(x=split_x, z=mid_z)], floor_material="hardwood_oak", light_on=True))
        rooms.append(RoomSchema(id="rm_bed2", name="Bedroom 2", room_type="bedroom", polygon=[PointXZ(x=split_x, z=mid_z), PointXZ(x=w, z=mid_z), PointXZ(x=w, z=d), PointXZ(x=split_x, z=d)], floor_material="carpet_plush", light_on=True))
        furniture.append(FurnitureSchema(id="f_bed1", name="Master Bed", category="bedroom", preset="queen_bed", position=PointXZ(x=round((split_x + w) * 0.52, 2), z=round(mid_z * 0.5, 2)), width=1.65, depth=2.0, height=0.92, color="#CBD5E1"))
        furniture.append(FurnitureSchema(id="f_bed2", name="Queen Bed", category="bedroom", preset="queen_bed", position=PointXZ(x=round((split_x + w) * 0.52, 2), z=round((mid_z + d) * 0.5, 2)), width=1.55, depth=1.95, height=0.9, color="#94A3B8"))
    else:
        # 3 or 4 ground-floor bedrooms along right & north-east zones
        z1 = round(d * 0.34, 2)
        z2 = round(d * 0.67, 2)
        walls.append(WallSchema(id="w_bdiv1", start=PointXZ(x=split_x, z=z1), end=PointXZ(x=w, z=z1), thickness=0.14, wall_type="interior"))
        walls.append(WallSchema(id="w_bdiv2", start=PointXZ(x=split_x, z=z2), end=PointXZ(x=w, z=z2), thickness=0.14, wall_type="interior"))
        doors.extend([
            DoorSchema(id="d_bed1", wall_id="w_spine", position=PointXZ(x=split_x, z=round(z1 * 0.5, 2)), width=0.88),
            DoorSchema(id="d_bed2", wall_id="w_spine", position=PointXZ(x=split_x, z=round((z1 + z2) / 2, 2)), width=0.88, swing_direction="right"),
            DoorSchema(id="d_bed3", wall_id="w_spine", position=PointXZ(x=split_x, z=round((z2 + d) / 2, 2)), width=0.88),
        ])
        windows.extend([
            WindowSchema(id="win_b1", wall_id="w_e", position=PointXZ(x=w, z=round(z1 * 0.5, 2)), width=1.4),
            WindowSchema(id="win_b2", wall_id="w_e", position=PointXZ(x=w, z=round((z1 + z2) / 2, 2)), width=1.4),
            WindowSchema(id="win_b3", wall_id="w_e", position=PointXZ(x=w, z=round((z2 + d) / 2, 2)), width=1.4),
        ])
        rooms.extend([
            RoomSchema(id="rm_bed1", name="Master Suite", room_type="bedroom", polygon=[PointXZ(x=split_x, z=0), PointXZ(x=w, z=0), PointXZ(x=w, z=z1), PointXZ(x=split_x, z=z1)], floor_material="parquet_herringbone", light_on=True),
            RoomSchema(id="rm_bed2", name="Bedroom 2", room_type="bedroom", polygon=[PointXZ(x=split_x, z=z1), PointXZ(x=w, z=z1), PointXZ(x=w, z=z2), PointXZ(x=split_x, z=z2)], floor_material="hardwood_oak", light_on=True),
            RoomSchema(id="rm_bed3", name="Bedroom 3", room_type="bedroom", polygon=[PointXZ(x=split_x, z=z2), PointXZ(x=w, z=z2), PointXZ(x=w, z=d), PointXZ(x=split_x, z=d)], floor_material="carpet_plush", light_on=True),
        ])
        furniture.extend([
            FurnitureSchema(id="f_bed1", name="Master Bed", category="bedroom", preset="queen_bed", position=PointXZ(x=round((split_x + w) * 0.55, 2), z=round(z1 * 0.5, 2)), width=1.65, depth=1.95, height=0.92, color="#CBD5E1"),
            FurnitureSchema(id="f_bed2", name="Bed 2", category="bedroom", preset="queen_bed", position=PointXZ(x=round((split_x + w) * 0.55, 2), z=round((z1 + z2) / 2, 2)), width=1.5, depth=1.9, height=0.9, color="#94A3B8"),
            FurnitureSchema(id="f_bed3", name="Bed 3", category="bedroom", preset="queen_bed", position=PointXZ(x=round((split_x + w) * 0.55, 2), z=round((z2 + d) / 2, 2)), width=1.5, depth=1.9, height=0.9, color="#CBD5E1"),
        ])

        if gf_beds >= 4:
            # Split top of living/dining into Bedroom 4 (4BHK single story)
            b4_z = round(bath_z * 0.45, 2)
            walls.append(WallSchema(id="w_b4_h", start=PointXZ(x=0, z=b4_z), end=PointXZ(x=bath_x, z=b4_z), thickness=0.14, wall_type="interior"))
            walls.append(WallSchema(id="w_b4_v", start=PointXZ(x=bath_x, z=0), end=PointXZ(x=bath_x, z=b4_z), thickness=0.14, wall_type="interior"))
            doors.append(DoorSchema(id="d_bed4", wall_id="w_b4_v", position=PointXZ(x=bath_x, z=round(b4_z * 0.5, 2)), width=0.85))
            rooms[0] = RoomSchema(
                id="rm_living",
                name="Living & Dining",
                room_type="living",
                polygon=[
                    PointXZ(x=bath_x, z=0), PointXZ(x=split_x, z=0), PointXZ(x=split_x, z=d),
                    PointXZ(x=bath_x, z=d), PointXZ(x=bath_x, z=bath_z), PointXZ(x=0, z=bath_z),
                    PointXZ(x=0, z=b4_z), PointXZ(x=bath_x, z=b4_z),
                ],
                floor_material=floor_main,
                light_on=True,
            )
            rooms.append(RoomSchema(id="rm_bed4", name="Bedroom 4", room_type="bedroom", polygon=[PointXZ(x=0, z=0), PointXZ(x=bath_x, z=0), PointXZ(x=bath_x, z=b4_z), PointXZ(x=0, z=b4_z)], floor_material="hardwood_oak", light_on=True))
            furniture = [f for f in furniture if f.id != "f_kitchen"]
            furniture.append(FurnitureSchema(id="f_bed4", name="Bed 4", category="bedroom", preset="queen_bed", position=PointXZ(x=round(bath_x * 0.5, 2), z=round(b4_z * 0.5, 2)), width=1.45, depth=1.85, height=0.9, color="#94A3B8"))

    stairs = (
        [StairSchema(id="st_main", floor_id="floor_0", start=PointXZ(x=round(split_x - 1.3, 2), z=round(d - 2.6, 2)), end=PointXZ(x=round(split_x - 0.3, 2), z=round(d - 0.4, 2)), width=1.0, height=2.8, risers_count=14)]
        if floors_count >= 2
        else []
    )

    floors = [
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
            stairs=stairs,
        )
    ]

    if floors_count >= 2:
        rem_beds = max(2, bedrooms_count - gf_beds)
        f1_walls = [
            WallSchema(id="f1_n", floor_id="floor_1", start=PointXZ(x=0, z=0), end=PointXZ(x=w, z=0), thickness=0.22, height=2.7, wall_type="exterior", material_ext=ext_mat),
            WallSchema(id="f1_e", floor_id="floor_1", start=PointXZ(x=w, z=0), end=PointXZ(x=w, z=d), thickness=0.22, height=2.7, wall_type="exterior", material_ext=ext_mat),
            WallSchema(id="f1_s", floor_id="floor_1", start=PointXZ(x=w, z=d), end=PointXZ(x=0, z=d), thickness=0.22, height=2.7, wall_type="exterior", material_ext=ext_mat),
            WallSchema(id="f1_w", floor_id="floor_1", start=PointXZ(x=0, z=d), end=PointXZ(x=0, z=0), thickness=0.22, height=2.7, wall_type="exterior", material_ext=ext_mat),
            WallSchema(id="f1_spine", floor_id="floor_1", start=PointXZ(x=split_x, z=0), end=PointXZ(x=split_x, z=d), thickness=0.14, height=2.7, wall_type="interior"),
            WallSchema(id="f1_div", floor_id="floor_1", start=PointXZ(x=split_x, z=mid_z), end=PointXZ(x=w, z=mid_z), thickness=0.14, height=2.7, wall_type="interior"),
        ]
        f1_doors = [
            DoorSchema(id="f1_d1", floor_id="floor_1", wall_id="f1_spine", position=PointXZ(x=split_x, z=round(mid_z * 0.5, 2)), width=0.9),
            DoorSchema(id="f1_d2", floor_id="floor_1", wall_id="f1_spine", position=PointXZ(x=split_x, z=round((mid_z + d) / 2, 2)), width=0.9, swing_direction="right"),
        ]
        f1_windows = [
            WindowSchema(id="f1_win_w", floor_id="floor_1", wall_id="f1_w", position=PointXZ(x=0, z=round(d * 0.5, 2)), width=1.8),
            WindowSchema(id="f1_win_e1", floor_id="floor_1", wall_id="f1_e", position=PointXZ(x=w, z=round(mid_z * 0.5, 2)), width=1.5),
            WindowSchema(id="f1_win_e2", floor_id="floor_1", wall_id="f1_e", position=PointXZ(x=w, z=round((mid_z + d) / 2, 2)), width=1.5),
        ]
        f1_rooms = [
            RoomSchema(id="f1_rm_lounge", floor_id="floor_1", name="Upper Family Lounge", room_type="living", polygon=[PointXZ(x=0, z=0), PointXZ(x=split_x, z=0), PointXZ(x=split_x, z=d), PointXZ(x=0, z=d)], floor_material="hardwood_oak", light_on=True),
            RoomSchema(id="f1_rm_b4", floor_id="floor_1", name=f"Bedroom {gf_beds + 1}", room_type="bedroom", polygon=[PointXZ(x=split_x, z=0), PointXZ(x=w, z=0), PointXZ(x=w, z=mid_z), PointXZ(x=split_x, z=mid_z)], floor_material="parquet_herringbone", light_on=True),
            RoomSchema(id="f1_rm_b5", floor_id="floor_1", name=f"Bedroom {gf_beds + 2}" if rem_beds >= 2 else "Upper Study", room_type="bedroom", polygon=[PointXZ(x=split_x, z=mid_z), PointXZ(x=w, z=mid_z), PointXZ(x=w, z=d), PointXZ(x=split_x, z=d)], floor_material="carpet_plush", light_on=True),
        ]
        f1_furn = [
            FurnitureSchema(id="f1_sofa", floor_id="floor_1", name="Lounge Sofa", category="living", preset="sofa_3seat", position=PointXZ(x=round(split_x * 0.45, 2), z=round(d * 0.45, 2)), width=2.0, depth=0.9, height=0.82, color="#3B82F6"),
            FurnitureSchema(id="f1_bed4", floor_id="floor_1", name="Upper Bed 1", category="bedroom", preset="queen_bed", position=PointXZ(x=round((split_x + w) * 0.52, 2), z=round(mid_z * 0.5, 2)), width=1.6, depth=2.0, height=0.92, color="#CBD5E1"),
            FurnitureSchema(id="f1_bed5", floor_id="floor_1", name="Upper Bed 2", category="bedroom", preset="queen_bed", position=PointXZ(x=round((split_x + w) * 0.52, 2), z=round((mid_z + d) / 2, 2)), width=1.6, depth=2.0, height=0.92, color="#94A3B8"),
        ]
        floors.append(
            FloorSchema(
                id="floor_1",
                name="First Floor",
                level=1,
                elevation=2.80,
                height=2.70,
                walls=f1_walls,
                doors=f1_doors,
                windows=f1_windows,
                rooms=f1_rooms,
                furniture=f1_furn,
            )
        )

    model = ArchitecturalModel(
        project_id=f"plan_{uuid.uuid4().hex[:8]}",
        name=name,
        units="feet",
        unit_system="imperial",
        building=BuildingSchema(
            total_floors=len(floors),
            default_height=2.80,
            roof=RoofSchema(roof_type=roof_type if roof_type in ("flat", "gable", "hip", "shed") else "flat", visible=False),
            site=SiteSchema(plot_width=round(w + 8, 1), plot_depth=round(d + 10, 1)),
        ),
        floors=floors,
    )
    solved, _ = clean_and_solve_model(model)
    return solved


def generate_candidate_layouts(
    preset_id: str = "3bhk",
    target_area_sqm: float = 138.0,
    bedrooms_count: int = 3,
    floors_count: int = 1,
    style: str = "modern",
    roof_type: str = "flat",
) -> List[ArchitecturalModel]:
    """Generates 3 zero-overlap candidate house models for 3BHK, 4BHK, 5BHK, or Villas."""
    label_base = preset_id.upper().replace("_", " ")
    variants = [
        (f"{label_base} — Classic Layout", 1.0, style),
        (f"{label_base} — Spacious Wing", 1.12, "villa" if "villa" in preset_id else style),
        (f"{label_base} — Estate Edition", 1.24, "timber"),
    ]
    return [
        build_house_plan(
            preset_id=preset_id,
            name=title,
            target_area_sqm=target_area_sqm * scale_mult,
            bedrooms_count=bedrooms_count,
            floors_count=floors_count,
            roof_type=roof_type,
            style=var_style,
        )
        for title, scale_mult, var_style in variants
    ]
