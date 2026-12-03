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
