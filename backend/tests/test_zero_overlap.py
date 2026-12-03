"""Tests for zero-overlap geometry invariants across walls, doors, windows, rooms, and furniture."""
from backend.app.schemas import (
    ArchitecturalModel, FloorSchema, WallSchema, DoorSchema,
    WindowSchema, RoomSchema, FurnitureSchema, PointXZ
)
from backend.app.geometry_engine.overlap_solver import clean_and_solve_model, compute_wall_trim
from backend.app.geometry_engine.mesh_generator import MeshGenerator


def test_collinear_and_duplicate_walls_merged():
    f = FloorSchema(
        walls=[
            WallSchema(id="w1", start=PointXZ(x=0, z=0), end=PointXZ(x=6, z=0), thickness=0.25, wall_type="exterior"),
            WallSchema(id="w2", start=PointXZ(x=4, z=0.02), end=PointXZ(x=10, z=0.02), thickness=0.25, wall_type="exterior"),
        ]
    )
    solved, report = clean_and_solve_model(ArchitecturalModel(floors=[f]))
    assert len(solved.floors[0].walls) == 1
    assert report["merged_walls"] == 1
    w = solved.floors[0].walls[0]
    assert abs(w.start.x - 0.0) < 0.05
    assert abs(w.end.x - 10.0) < 0.05


def test_x_crossing_walls_split_without_overlap():
    f = FloorSchema(
        walls=[
            WallSchema(id="w_h", start=PointXZ(x=0, z=4), end=PointXZ(x=10, z=4), thickness=0.20, wall_type="exterior"),
            WallSchema(id="w_v", start=PointXZ(x=5, z=0), end=PointXZ(x=5, z=8), thickness=0.15, wall_type="interior"),
        ]
    )
    solved, report = clean_and_solve_model(ArchitecturalModel(floors=[f]))
    assert report["split_crossings"] >= 1
    assert len(solved.floors[0].walls) == 3  # Exterior unsplit + 2 interior T-junction halves


def test_corner_and_t_junction_trims_prevent_3d_overlap():
    w1 = WallSchema(id="w1", start=PointXZ(x=0, z=0), end=PointXZ(x=10, z=0), thickness=0.24, wall_type="exterior")
    w2 = WallSchema(id="w2", start=PointXZ(x=10, z=0), end=PointXZ(x=10, z=8), thickness=0.24, wall_type="exterior")
    w3 = WallSchema(id="w3", start=PointXZ(x=5, z=0), end=PointXZ(x=5, z=5), thickness=0.15, wall_type="interior")
    gen = MeshGenerator()
    m2 = gen.generate_wall_mesh(w2, all_walls=[w1, w2, w3])
    m3 = gen.generate_wall_mesh(w3, all_walls=[w1, w2, w3])
    assert min(v[2] for v in m2["vertices"]) >= 0.12 - 1e-4
    assert min(v[2] for v in m3["vertices"]) >= 0.12 - 1e-4


def test_openings_never_overlap_on_same_wall():
    w = WallSchema(id="w_front", start=PointXZ(x=0, z=0), end=PointXZ(x=6, z=0), thickness=0.24, wall_type="exterior")
    d1 = DoorSchema(id="d1", wall_id="w_front", position=PointXZ(x=2.0, z=0), width=1.0)
    win1 = WindowSchema(id="win1", wall_id="w_front", position=PointXZ(x=2.2, z=0), width=1.4)
    solved, _ = clean_and_solve_model(ArchitecturalModel(floors=[FloorSchema(walls=[w], doors=[d1], windows=[win1])]))
    sd = solved.floors[0].doors[0]
    sw = solved.floors[0].windows[0]
    gap = abs(sw.position.x - sd.position.x) - (sd.width / 2 + sw.width / 2)
    assert gap >= 0.059, f"Door and window must not overlap, got gap={gap}"


def test_overlapping_rooms_and_furniture_resolved():
    w = [
        WallSchema(id="w1", start=PointXZ(x=0, z=0), end=PointXZ(x=8, z=0), thickness=0.2, wall_type="exterior"),
        WallSchema(id="w2", start=PointXZ(x=8, z=0), end=PointXZ(x=8, z=6), thickness=0.2, wall_type="exterior"),
        WallSchema(id="w3", start=PointXZ(x=8, z=6), end=PointXZ(x=0, z=6), thickness=0.2, wall_type="exterior"),
        WallSchema(id="w4", start=PointXZ(x=0, z=6), end=PointXZ(x=0, z=0), thickness=0.2, wall_type="exterior"),
    ]
    rooms = [
        RoomSchema(id="r1", name="Living", polygon=[PointXZ(x=0, z=0), PointXZ(x=5, z=0), PointXZ(x=5, z=6), PointXZ(x=0, z=6)]),
        RoomSchema(id="r2", name="Bedroom", polygon=[PointXZ(x=4, z=0), PointXZ(x=8, z=0), PointXZ(x=8, z=6), PointXZ(x=4, z=6)]),
    ]
    furn = [
        FurnitureSchema(id="f1", name="Sofa", position=PointXZ(x=2.5, z=3.0), width=2.0, depth=1.0),
        FurnitureSchema(id="f2", name="Table", position=PointXZ(x=2.5, z=3.0), width=1.4, depth=0.9),
    ]
    solved, report = clean_and_solve_model(ArchitecturalModel(floors=[FloorSchema(walls=w, rooms=rooms, furniture=furn)]))
    assert report["room_fixes"] >= 1
    total_area = sum(r.area_sqm for r in solved.floors[0].rooms)
    assert abs(total_area - 48.0) < 0.5
    if len(solved.floors[0].furniture) == 2:
        f1, f2 = solved.floors[0].furniture
        assert abs(f1.position.x - f2.position.x) > 0.2 or abs(f1.position.z - f2.position.z) > 0.2
