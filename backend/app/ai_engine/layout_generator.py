"""
Parametric House Layout Generator & 15 AI Floor Plan Prompt Templates.
Produces zero-overlap multi-room house models inspired by:
- Tiiny Host Property Explorer (interactive 3D cutaway & full house plans)
- OpenArt 15 AI Prompts for 2D, 3D & House Plans
"""
import uuid
from typing import List, Dict, Any
from backend.app.schemas import (
    ArchitecturalModel, FloorSchema, WallSchema, DoorSchema, WindowSchema,
    RoomSchema, FurnitureSchema, PointXZ, BuildingSchema, RoofSchema, SiteSchema
)
from backend.app.geometry_engine.overlap_solver import clean_and_solve_model


FLOOR_PLAN_PROMPT_TEMPLATES: List[Dict[str, Any]] = [
    # 5 x 2D Architectural Floor Plans
    {
        "id": "2d_modern_1br",
        "category": "2D Floor Plan",
        "title": "Modern 1-Bedroom Apartment",
        "bedrooms": 1,
        "bathrooms": 1,
        "area_sqm": 68,
        "roof_type": "flat",
        "prompt": "Detailed 2D architectural floor plan of a modern 1-bedroom apartment, top-down orthographic view, clean black lines on white background, rooms clearly labeled with dimensions, wall thickness, door swings, north arrow --no perspective view",
    },
    {
        "id": "2d_family_3br",
        "category": "2D Floor Plan",
        "title": "Contemporary 3-Bedroom Family Home",
        "bedrooms": 3,
        "bathrooms": 2,
        "area_sqm": 135,
        "roof_type": "gable",
        "prompt": "Technical 2D architectural floor plan of a 3-bedroom 2-bath single-story family home, flat top-down orthographic blueprint, labeled living room, kitchen, master suite, crisp CAD lineweights, door swing arcs --no perspective view",
    },
    {
        "id": "2d_tiny_house",
        "category": "2D Floor Plan",
        "title": "Efficient Tiny House Plan",
        "bedrooms": 1,
        "bathrooms": 1,
        "area_sqm": 42,
        "roof_type": "shed",
        "prompt": "Tiny house 2D floor plan layout, efficient space utilization, compact kitchen, bathroom, sleeping zone, clean orthographic drawing with dimension scale bar --no 3d render",
    },
    {
        "id": "2d_studio_loft",
        "category": "2D Floor Plan",
        "title": "Open-Concept Studio Loft",
        "bedrooms": 1,
        "bathrooms": 1,
        "area_sqm": 58,
        "roof_type": "flat",
        "prompt": "Minimalist 2D floor plan of an open-plan studio loft with kitchen island, study nook, and bathroom, top-down CAD drawing, crisp black walls on white --no perspective view",
    },
    {
        "id": "2d_courtyard_lshape",
        "category": "2D Floor Plan",
        "title": "L-Shaped Courtyard Residence",
        "bedrooms": 3,
        "bathrooms": 2,
        "area_sqm": 152,
        "roof_type": "hip",
        "prompt": "2D architectural blueprint of an L-shaped courtyard home separating social living wing from private bedroom wing, orthographic top-down view with dimensions and door swings --no perspective view",
    },
    # 5 x 3D Cutaway Floor Plans
    {
        "id": "3d_cutaway_villa",
        "category": "3D Cutaway Plan",
        "title": "Luxury Cutaway Family Villa",
        "bedrooms": 3,
        "bathrooms": 2,
        "area_sqm": 148,
        "roof_type": "gable",
        "prompt": "3D architectural floor plan, cutaway isometric view at 45 degrees of a contemporary family home, hardwood oak floors, fully furnished living room and kitchen, soft realistic sunlight shadows --ar 16:9",
    },
    {
        "id": "3d_scandi_cabin",
        "category": "3D Cutaway Plan",
        "title": "Scandinavian Timber House",
        "bedrooms": 2,
        "bathrooms": 1,
        "area_sqm": 96,
        "roof_type": "gable",
        "prompt": "3D dollhouse cutaway floor plan of a Scandinavian minimalist timber house, warm oak flooring, chalk-white walls, cozy furnishings, soft morning shadows --ar 16:9",
    },
    {
        "id": "3d_urban_loft",
        "category": "3D Cutaway Plan",
        "title": "Urban Industrial Penthouse",
        "bedrooms": 2,
        "bathrooms": 2,
        "area_sqm": 115,
        "roof_type": "flat",
        "prompt": "3D cutaway floor plan of an industrial urban residence, polished concrete floors, dark steel window frames, open kitchen and lounge, architectural visualization --ar 16:9",
    },
    {
        "id": "3d_mediterranean",
        "category": "3D Cutaway Plan",
        "title": "Mediterranean Courtyard Home",
        "bedrooms": 3,
        "bathrooms": 2,
        "area_sqm": 160,
        "roof_type": "hip",
        "prompt": "3D isometric cutaway floor plan of a Mediterranean villa, warm stucco walls, travertine marble tile, bright airy rooms with arched entryways and patio --ar 16:9",
    },
    {
        "id": "3d_midcentury",
        "category": "3D Cutaway Plan",
        "title": "Mid-Century Modern Bungalow",
        "bedrooms": 2,
        "bathrooms": 2,
        "area_sqm": 118,
        "roof_type": "shed",
        "prompt": "3D cutaway floor plan of a mid-century modern bungalow, large floor-to-ceiling windows, herringbone parquet flooring, clean geometric room layout --ar 16:9",
    },
    # 5 x Full House & Site Plans
    {
        "id": "house_two_story",
        "category": "House & Site Plan",
        "title": "2-Story Suburban Craftsman",
        "bedrooms": 4,
        "bathrooms": 3,
        "area_sqm": 195,
        "roof_type": "gable",
        "prompt": "Comprehensive multi-level residential house plan, 2-story modern craftsman home with driveway, front porch, and garden setback, clean architectural presentation --ar 3:2",
    },
    {
        "id": "house_farmhouse",
        "category": "House & Site Plan",
        "title": "Modern Gable Farmhouse",
        "bedrooms": 3,
        "bathrooms": 2,
        "area_sqm": 155,
        "roof_type": "gable",
        "prompt": "Modern farmhouse house plan with pitched gable roof, wraparound porch, open great room, and private bedroom wing, clean site layout --ar 3:2",
    },
    {
        "id": "house_townhouse",
        "category": "House & Site Plan",
        "title": "Compact 2-Story Townhouse",
        "bedrooms": 3,
        "bathrooms": 2,
        "area_sqm": 130,
        "roof_type": "flat",
        "prompt": "Narrow-lot 2-story modern townhouse architectural plan, living and kitchen on ground floor, bedrooms upstairs, crisp architectural section --ar 3:2",
    },
    {
        "id": "house_ranch",
        "category": "House & Site Plan",
        "title": "Accessible Single-Level Ranch",
        "bedrooms": 3,
        "bathrooms": 2,
        "area_sqm": 140,
        "roof_type": "hip",
        "prompt": "Single-level accessible ranch house plan, wide hallways, step-free entry, central living hall and split bedrooms, residential architecture --ar 3:2",
    },
    {
        "id": "house_duplex",
        "category": "House & Site Plan",
        "title": "Contemporary Double-Height Villa",
        "bedrooms": 4,
        "bathrooms": 3,
        "area_sqm": 210,
        "roof_type": "shed",
        "prompt": "Contemporary two-level architectural villa with shed roof, open-plan ground floor, upper master suite, landscaped garden plot --ar 3:2",
    },
]


def _build_rect_room_plan(
    name: str,
    w: float,
    d: float,
    bedrooms: int,
    bathrooms: int,
    floors_count: int = 1,
    roof_type: str = "gable",
    style: str = "modern",
) -> ArchitecturalModel:
    """Constructs a clean, partitioned, zero-overlap house plan within a [0,w] x [0,d] footprint."""
    w = max(7.5, min(18.0, w))
    d = max(6.5, min(14.0, d))
    split_x = round(w * 0.52, 2)
    mid_z = round(d * 0.50, 2)
    bath_z = round(d * 0.64, 2)
    bath_x = round(split_x * 0.58, 2)

    ext_mat = "stucco_white" if style in ("modern", "mediterranean") else "timber_cladding"
    floor_main = "parquet_herringbone" if style == "contemporary_warm" else "hardwood_oak"

    walls: List[WallSchema] = [
        WallSchema(id="w_top", start=PointXZ(x=0, z=0), end=PointXZ(x=w, z=0), thickness=0.24, wall_type="exterior", material_ext=ext_mat),
        WallSchema(id="w_right", start=PointXZ(x=w, z=0), end=PointXZ(x=w, z=d), thickness=0.24, wall_type="exterior", material_ext=ext_mat),
        WallSchema(id="w_bottom", start=PointXZ(x=w, z=d), end=PointXZ(x=0, z=d), thickness=0.24, wall_type="exterior", material_ext=ext_mat),
        WallSchema(id="w_left", start=PointXZ(x=0, z=d), end=PointXZ(x=0, z=0), thickness=0.24, wall_type="exterior", material_ext=ext_mat),
        # Central spine
        WallSchema(id="w_spine", start=PointXZ(x=split_x, z=0), end=PointXZ(x=split_x, z=d), thickness=0.15, wall_type="interior"),
        # Bath partition on left-bottom
        WallSchema(id="w_bath_h", start=PointXZ(x=0, z=bath_z), end=PointXZ(x=bath_x, z=bath_z), thickness=0.14, wall_type="interior"),
        WallSchema(id="w_bath_v", start=PointXZ(x=bath_x, z=bath_z), end=PointXZ(x=bath_x, z=d), thickness=0.14, wall_type="interior"),
    ]

    doors: List[DoorSchema] = [
        DoorSchema(id="d_entry", wall_id="w_bottom", position=PointXZ(x=round((bath_x + split_x) / 2, 2), z=d), width=1.0, door_type="single"),
        DoorSchema(id="d_bath", wall_id="w_bath_h", position=PointXZ(x=round(bath_x * 0.55, 2), z=bath_z), width=0.80),
        DoorSchema(id="d_master", wall_id="w_spine", position=PointXZ(x=split_x, z=round(mid_z * 0.5, 2)), width=0.90),
    ]

    windows: List[WindowSchema] = [
        WindowSchema(id="win_living_1", wall_id="w_left", position=PointXZ(x=0, z=round(bath_z * 0.45, 2)), width=1.8),
        WindowSchema(id="win_living_2", wall_id="w_top", position=PointXZ(x=round(split_x * 0.5, 2), z=0), width=1.6),
        WindowSchema(id="win_master", wall_id="w_top", position=PointXZ(x=round((split_x + w) / 2, 2), z=0), width=1.6),
    ]

    rooms: List[RoomSchema] = [
        RoomSchema(
            id="rm_living",
            name="Living & Kitchen",
            room_type="living",
            polygon=[
                PointXZ(x=0, z=0),
                PointXZ(x=split_x, z=0),
                PointXZ(x=split_x, z=d),
                PointXZ(x=bath_x, z=d),
                PointXZ(x=bath_x, z=bath_z),
                PointXZ(x=0, z=bath_z),
            ],
            floor_material=floor_main,
        ),
        RoomSchema(
            id="rm_bath",
            name="Bathroom",
            room_type="bathroom",
            polygon=[
                PointXZ(x=0, z=bath_z),
                PointXZ(x=bath_x, z=bath_z),
                PointXZ(x=bath_x, z=d),
                PointXZ(x=0, z=d),
            ],
            floor_material="tile_marble",
        ),
    ]

    furniture: List[FurnitureSchema] = [
        FurnitureSchema(
            id="f_sofa",
            name="Living Sofa",
            category="living",
            preset="sofa_3seat",
            position=PointXZ(x=round(split_x * 0.35, 2), z=round(bath_z * 0.42, 2)),
            width=2.1,
            depth=0.9,
            height=0.82,
            color="#3B82F6",
        ),
        FurnitureSchema(
            id="f_dining",
            name="Dining Table",
            category="dining",
            preset="dining_table",
            position=PointXZ(x=round(split_x * 0.72, 2), z=round(bath_z * 0.32, 2)),
            width=1.4,
            depth=0.9,
            height=0.76,
            color="#A16207",
        ),
        FurnitureSchema(
            id="f_vanity",
            name="Bath Vanity",
            category="bathroom",
            preset="toilet_vanity",
            position=PointXZ(x=round(bath_x * 0.45, 2), z=round((bath_z + d) / 2, 2)),
            width=0.9,
            depth=0.55,
            height=0.85,
            color="#E2E8F0",
        ),
    ]

    if bedrooms >= 2:
        walls.append(WallSchema(id="w_bed_div", start=PointXZ(x=split_x, z=mid_z), end=PointXZ(x=w, z=mid_z), thickness=0.14, wall_type="interior"))
        doors.append(DoorSchema(id="d_bed2", wall_id="w_spine", position=PointXZ(x=split_x, z=round((mid_z + d) / 2, 2)), width=0.90, swing_direction="right"))
        windows.append(WindowSchema(id="win_bed2", wall_id="w_right", position=PointXZ(x=w, z=round((mid_z + d) / 2, 2)), width=1.4))
        rooms.append(
            RoomSchema(
                id="rm_master",
                name="Master Bedroom",
                room_type="bedroom",
                polygon=[PointXZ(x=split_x, z=0), PointXZ(x=w, z=0), PointXZ(x=w, z=mid_z), PointXZ(x=split_x, z=mid_z)],
                floor_material="hardwood_oak",
            )
        )
        rooms.append(
            RoomSchema(
                id="rm_bed2",
                name="Bedroom 2" if bedrooms == 2 else "Guest Suite",
                room_type="bedroom",
                polygon=[PointXZ(x=split_x, z=mid_z), PointXZ(x=w, z=mid_z), PointXZ(x=w, z=d), PointXZ(x=split_x, z=d)],
                floor_material="carpet_plush",
            )
        )
        furniture.append(
            FurnitureSchema(
                id="f_bed1",
                name="Queen Bed",
                category="bedroom",
                preset="queen_bed",
                position=PointXZ(x=round((split_x + w) * 0.52, 2), z=round(mid_z * 0.45, 2)),
                width=1.65,
                depth=2.05,
                height=0.95,
                color="#E2E8F0",
            )
        )
        furniture.append(
            FurnitureSchema(
                id="f_bed2",
                name="Guest Bed",
                category="bedroom",
                preset="queen_bed",
                position=PointXZ(x=round((split_x + w) * 0.52, 2), z=round((mid_z + d) * 0.52, 2)),
                width=1.45,
                depth=1.95,
                height=0.90,
                color="#CBD5E1",
            )
        )
    else:
        windows.append(WindowSchema(id="win_bed1_r", wall_id="w_right", position=PointXZ(x=w, z=round(d * 0.5, 2)), width=1.5))
        rooms.append(
            RoomSchema(
                id="rm_master",
                name="Bedroom Suite",
                room_type="bedroom",
                polygon=[PointXZ(x=split_x, z=0), PointXZ(x=w, z=0), PointXZ(x=w, z=d), PointXZ(x=split_x, z=d)],
                floor_material="hardwood_oak",
            )
        )
        furniture.append(
            FurnitureSchema(
                id="f_bed1",
                name="Queen Bed",
                category="bedroom",
                preset="queen_bed",
                position=PointXZ(x=round((split_x + w) * 0.52, 2), z=round(d * 0.45, 2)),
                width=1.65,
                depth=2.05,
                height=0.95,
                color="#E2E8F0",
            )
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
        )
    ]

    if floors_count >= 2:
        # Clean second story sitting directly on the primary structural envelope
        f1_walls = [
            WallSchema(id="f1_w_top", floor_id="floor_1", start=PointXZ(x=0, z=0), end=PointXZ(x=w, z=0), thickness=0.22, wall_type="exterior", material_ext=ext_mat),
            WallSchema(id="f1_w_right", floor_id="floor_1", start=PointXZ(x=w, z=0), end=PointXZ(x=w, z=d), thickness=0.22, wall_type="exterior", material_ext=ext_mat),
            WallSchema(id="f1_w_bottom", floor_id="floor_1", start=PointXZ(x=w, z=d), end=PointXZ(x=0, z=d), thickness=0.22, wall_type="exterior", material_ext=ext_mat),
            WallSchema(id="f1_w_left", floor_id="floor_1", start=PointXZ(x=0, z=d), end=PointXZ(x=0, z=0), thickness=0.22, wall_type="exterior", material_ext=ext_mat),
            WallSchema(id="f1_w_div", floor_id="floor_1", start=PointXZ(x=split_x, z=0), end=PointXZ(x=split_x, z=d), thickness=0.14, wall_type="interior"),
        ]
        f1_doors = [
            DoorSchema(id="f1_d_suite", floor_id="floor_1", wall_id="f1_w_div", position=PointXZ(x=split_x, z=round(d * 0.5, 2)), width=0.90),
        ]
        f1_windows = [
            WindowSchema(id="f1_win_l", floor_id="floor_1", wall_id="f1_w_left", position=PointXZ(x=0, z=round(d * 0.5, 2)), width=1.6),
            WindowSchema(id="f1_win_r", floor_id="floor_1", wall_id="f1_w_right", position=PointXZ(x=w, z=round(d * 0.5, 2)), width=1.6),
        ]
        f1_rooms = [
            RoomSchema(
                id="f1_rm_lounge",
                floor_id="floor_1",
                name="Upper Loft Lounge",
                room_type="living",
                polygon=[PointXZ(x=0, z=0), PointXZ(x=split_x, z=0), PointXZ(x=split_x, z=d), PointXZ(x=0, z=d)],
                floor_material="hardwood_oak",
            ),
            RoomSchema(
                id="f1_rm_suite",
                floor_id="floor_1",
                name="Upper Master Wing",
                room_type="bedroom",
                polygon=[PointXZ(x=split_x, z=0), PointXZ(x=w, z=0), PointXZ(x=w, z=d), PointXZ(x=split_x, z=d)],
                floor_material="parquet_herringbone",
            ),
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
            )
        )

    model = ArchitecturalModel(
        project_id=f"gen_{uuid.uuid4().hex[:8]}",
        name=name,
        building=BuildingSchema(
            total_floors=len(floors),
            default_height=2.80,
            roof=RoofSchema(roof_type=roof_type if roof_type in ("gable", "hip", "shed", "flat") else "gable", visible=False),
            site=SiteSchema(plot_width=round(w + 8, 1), plot_depth=round(d + 10, 1)),
        ),
        floors=floors,
    )
    solved, _ = clean_and_solve_model(model)
    return solved


def generate_candidate_layouts(
    prompt: str = "Modern 3-bedroom house",
    target_area_sqm: float = 120.0,
    bedrooms_count: int = 3,
    bathrooms_count: int = 2,
    floors_count: int = 1,
    style: str = "modern",
    roof_type: str = "gable",
) -> List[ArchitecturalModel]:
    """Generates 3 conflict-free candidate house models tailored to user constraints."""
    aspect_variants = [
        ("Concept A — Balanced Pavilion", 1.25, "gable"),
        ("Concept B — Wide Courtyard", 1.48, "hip"),
        ("Concept C — Compact Urban", 1.05, "flat" if roof_type == "flat" else "shed"),
    ]
    per_floor_area = max(45.0, target_area_sqm / max(1, floors_count))
    candidates: List[ArchitecturalModel] = []
    for title, ratio, variant_roof in aspect_variants:
        d = round((per_floor_area / ratio) ** 0.5, 1)
        w = round(d * ratio, 1)
        m = _build_rect_room_plan(
            name=title,
            w=w,
            d=d,
            bedrooms=bedrooms_count,
            bathrooms=bathrooms_count,
            floors_count=floors_count,
            roof_type=roof_type or variant_roof,
            style=style,
        )
        m.metadata = {"prompt": prompt, "variant": title}
        candidates.append(m)
    return candidates
