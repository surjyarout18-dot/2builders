"""
FastAPI REST Endpoints for 2builders.
Supports stateless Vercel serverless endpoints and 3BHK/4BHK/5BHK/Villa generators.
"""
import uuid
import time
from typing import Dict, Any, Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Response
from pydantic import BaseModel
from backend.app.schemas import ArchitecturalModel, FloorSchema, BuildingSchema, ScaleCalibrationSchema
from backend.app.ai_engine.pipeline import process_floor_plan
from backend.app.ai_engine.layout_generator import generate_candidate_layouts, HOUSE_PRESET_SPECS
from backend.app.geometry_engine.overlap_solver import clean_and_solve_model
from backend.app.geometry_engine.glb_exporter import export_model_to_glb, export_model_to_obj

router = APIRouter(prefix="/api/v1")

PROJECTS_DB: Dict[str, Dict[str, Any]] = {}
FILES_DB: Dict[str, bytes] = {}
MODELS_DB: Dict[str, ArchitecturalModel] = {}


class CreateProjectRequest(BaseModel):
    name: str = "New House Plan"
    description: Optional[str] = "2D floor plan to 3D house conversion"


class AnalyzeRequest(BaseModel):
    scale_meters_per_pixel: Optional[float] = 0.02


class GeneratePlanRequest(BaseModel):
    preset_id: str = "3bhk"
    target_area_sqm: float = 138.0
    bedrooms_count: int = 3
    floors_count: int = 1
    style: str = "modern"
    roof_type: str = "flat"


@router.get("/health")
def health_check() -> Dict[str, Any]:
    return {"status": "ok", "service": "2builders", "version": "2.1.0"}


@router.post("/analyze-upload")
async def analyze_upload_stateless(
    file: UploadFile = File(...),
    scale_meters_per_pixel: float = Form(0.02),
    project_name: str = Form("Converted Floor Plan House"),
) -> ArchitecturalModel:
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file uploaded")
    try:
        return process_floor_plan(
            image_bytes=content,
            scale_meters_per_pixel=max(0.002, min(0.25, scale_meters_per_pixel)),
            project_name=project_name,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/validate-geometry")
def validate_geometry_stateless(model: ArchitecturalModel) -> Dict[str, Any]:
    solved, report = clean_and_solve_model(model)
    return {"model": solved, "overlap_report": report}


@router.get("/house-presets")
def list_house_presets() -> Dict[str, Any]:
    """Returns 3BHK, 4BHK, 5BHK, and Villa preset specifications."""
    return {"count": len(HOUSE_PRESET_SPECS), "presets": HOUSE_PRESET_SPECS}


@router.post("/generate-plan")
def generate_plan_endpoint(req: GeneratePlanRequest) -> Dict[str, Any]:
    """Generates 3 zero-overlap candidate 2D/3D house models for 3BHK/4BHK/5BHK/Villas."""
    candidates = generate_candidate_layouts(
        preset_id=req.preset_id,
        target_area_sqm=req.target_area_sqm,
        bedrooms_count=req.bedrooms_count,
        floors_count=req.floors_count,
        style=req.style,
        roof_type=req.roof_type,
    )
    return {"count": len(candidates), "candidates": candidates}


@router.post("/export/glb")
def export_glb_stateless(model: ArchitecturalModel) -> Response:
    solved, _ = clean_and_solve_model(model)
    data = export_model_to_glb(solved)
    safe_name = (solved.name or "house_model").replace(" ", "_")
    return Response(
        content=data,
        media_type="model/gltf-binary",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.glb"'},
    )


@router.post("/export/obj")
def export_obj_stateless(model: ArchitecturalModel) -> Response:
    solved, _ = clean_and_solve_model(model)
    obj_text = export_model_to_obj(solved)
    safe_name = (solved.name or "house_model").replace(" ", "_")
    return Response(
        content=obj_text,
        media_type="text/plain",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.obj"'},
    )


@router.post("/projects")
def create_project(req: CreateProjectRequest) -> Dict[str, Any]:
    project_id = f"proj_{uuid.uuid4().hex[:8]}"
    now = int(time.time())
    proj = {
        "id": project_id,
        "name": req.name,
        "description": req.description,
        "created_at": now,
        "updated_at": now,
    }
    PROJECTS_DB[project_id] = proj
    MODELS_DB[project_id] = ArchitecturalModel(
        project_id=project_id,
        name=req.name,
        building=BuildingSchema(total_floors=1, default_height=2.80),
        calibration=ScaleCalibrationSchema(),
        floors=[FloorSchema()],
    )
    return proj


@router.post("/projects/{project_id}/upload")
async def upload_project_image(project_id: str, file: UploadFile = File(...)) -> Dict[str, Any]:
    if project_id not in PROJECTS_DB:
        raise HTTPException(status_code=404, detail="Project not found")
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file uploaded")
    FILES_DB[project_id] = content
    return {"project_id": project_id, "bytes_received": len(content), "status": "uploaded"}


@router.post("/projects/{project_id}/analyze")
def analyze_project_image(project_id: str, req: AnalyzeRequest) -> ArchitecturalModel:
    if project_id not in PROJECTS_DB or project_id not in FILES_DB:
        raise HTTPException(status_code=404, detail="Project or uploaded floor plan not found")
    model = process_floor_plan(
        image_bytes=FILES_DB[project_id],
        scale_meters_per_pixel=req.scale_meters_per_pixel or 0.02,
        project_id=project_id,
        project_name=PROJECTS_DB[project_id]["name"],
    )
    MODELS_DB[project_id] = model
    return model
