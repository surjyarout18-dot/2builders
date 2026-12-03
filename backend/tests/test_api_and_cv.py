"""End-to-end API, CV pipeline, house presets (3BHK/4BHK/5BHK/Villa), and GLB/OBJ export tests."""
import cv2
import numpy as np
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def _create_synthetic_floorplan_png() -> bytes:
    img = np.full((420, 560, 3), 255, dtype=np.uint8)
    cv2.rectangle(img, (60, 60), (500, 360), (10, 10, 10), 10)
    cv2.line(img, (280, 60), (280, 360), (10, 10, 10), 7)
    cv2.line(img, (60, 220), (280, 220), (10, 10, 10), 7)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def test_health_and_house_presets():
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    p = client.get("/api/v1/house-presets")
    assert p.status_code == 200
    ids = [item["id"] for item in p.json()["presets"]]
    assert "3bhk" in ids and "4bhk" in ids and "5bhk" in ids and "villa_courtyard" in ids


def test_stateless_analyze_upload_and_exports():
    png_bytes = _create_synthetic_floorplan_png()
    resp = client.post(
        "/api/v1/analyze-upload",
        files={"file": ("plan.png", png_bytes, "image/png")},
        data={"scale_meters_per_pixel": "0.025", "project_name": "Test Villa"},
    )
    assert resp.status_code == 200
    model = resp.json()
    assert model["unit_system"] == "imperial"
    assert model["building"]["roof"]["roof_type"] == "flat"
    assert len(model["floors"][0]["walls"]) >= 4

    glb = client.post("/api/v1/export/glb", json=model)
    assert glb.status_code == 200
    assert glb.content[:4] == b"glTF"

    obj = client.post("/api/v1/export/obj", json=model)
    assert obj.status_code == 200
    assert "v " in obj.text


def test_generate_3bhk_and_5bhk_candidates():
    resp = client.post(
        "/api/v1/generate-plan",
        json={"preset_id": "5bhk", "target_area_sqm": 270, "bedrooms_count": 5, "floors_count": 2, "roof_type": "flat"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["count"] == 3
    first = data["candidates"][0]
    assert len(first["floors"]) == 2
    assert first["unit_system"] == "imperial"
    assert first["building"]["roof"]["roof_type"] == "flat"


def test_multi_style_floor_plan_cv_modes():
    from backend.app.ai_engine.pipeline import process_floor_plan

    # 1. Mixed thick-outer + thin-interior blueprint inside a 1px page border + colored CAD dimension lines
    img = np.full((600, 800, 3), 255, dtype=np.uint8)
    cv2.rectangle(img, (15, 15), (785, 585), (40, 40, 40), 1)  # thin page frame should be stripped
    cv2.rectangle(img, (100, 100), (700, 500), (15, 15, 15), 10)  # solid outer walls
    cv2.line(img, (400, 100), (400, 500), (15, 15, 15), 3)  # thin 3px interior divider
    cv2.line(img, (100, 300), (400, 300), (15, 15, 15), 3)  # thin 3px interior divider
    cv2.line(img, (100, 60), (700, 60), (40, 140, 230), 2)  # orange colored CAD dimension line
    ok, buf1 = cv2.imencode(".png", img)
    assert ok
    m1 = process_floor_plan(buf1.tobytes(), scale_meters_per_pixel=0.02, project_name="Mixed CAD")
    fl1 = m1.floors[0]
    assert len(fl1.walls) >= 6
    assert len(fl1.rooms) >= 3

    # 2. Inverted dark navy blueprint (white walls on dark background)
    dark = np.full((500, 640, 3), (45, 22, 12), dtype=np.uint8)
    cv2.rectangle(dark, (80, 80), (560, 420), (240, 245, 250), 8)
    cv2.line(dark, (320, 80), (320, 420), (240, 245, 250), 6)
    ok2, buf2 = cv2.imencode(".png", dark)
    assert ok2
    m2 = process_floor_plan(buf2.tobytes(), scale_meters_per_pixel=0.02, project_name="Dark Blueprint")
    fl2 = m2.floors[0]
    assert len(fl2.walls) >= 5
    assert len(fl2.rooms) >= 2
