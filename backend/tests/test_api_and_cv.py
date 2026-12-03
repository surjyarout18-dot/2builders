"""End-to-end API, CV pipeline, prompt templates, and GLB/OBJ export tests."""
import cv2
import numpy as np
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def _create_synthetic_floorplan_png() -> bytes:
    img = np.full((420, 560, 3), 255, dtype=np.uint8)
    # Outer rectangle
    cv2.rectangle(img, (60, 60), (500, 360), (10, 10, 10), 10)
    # Interior divider wall
    cv2.line(img, (280, 60), (280, 360), (10, 10, 10), 7)
    cv2.line(img, (60, 220), (280, 220), (10, 10, 10), 7)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def test_health_and_prompt_templates():
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    t = client.get("/api/v1/prompt-templates")
    assert t.status_code == 200
    assert t.json()["count"] == 15


def test_stateless_analyze_upload_and_exports():
    png_bytes = _create_synthetic_floorplan_png()
    resp = client.post(
        "/api/v1/analyze-upload",
        files={"file": ("plan.png", png_bytes, "image/png")},
        data={"scale_meters_per_pixel": "0.025", "project_name": "Test Villa"},
    )
    assert resp.status_code == 200
    model = resp.json()
    assert len(model["floors"][0]["walls"]) >= 4

    glb = client.post("/api/v1/export/glb", json=model)
    assert glb.status_code == 200
    assert glb.content[:4] == b"glTF"

    obj = client.post("/api/v1/export/obj", json=model)
    assert obj.status_code == 200
    assert "v " in obj.text


def test_generate_plan_candidates():
    resp = client.post(
        "/api/v1/generate-plan",
        json={"prompt": "3BR contemporary home", "target_area_sqm": 130, "bedrooms_count": 3, "floors_count": 2},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["count"] == 3
    assert len(data["candidates"][0]["floors"]) == 2
