"""Canonical architectural Pydantic schemas for 2builders."""
from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field


class PointXZ(BaseModel):
    """2D ground-plane coordinate in meters (X = east/right, Z = south/down)."""
    x: float
    z: float


class WallSchema(BaseModel):
    """Structural or partition wall segment between two 2D endpoints."""
    id: str
    floor_id: str = "floor_0"
    start: PointXZ
    end: PointXZ
    thickness: float = 0.20
    height: float = 2.80
    wall_type: Literal["exterior", "interior"] = "interior"
    material_ext: str = "stucco_white"
    material_int: str = "drywall_warm"
    color: str = "#F1F5F9"


class DoorSchema(BaseModel):
    """Door opening hosted along a specific wall."""
    id: str
    floor_id: str = "floor_0"
    wall_id: Optional[str] = None
    position: PointXZ
    width: float = 0.90
    height: float = 2.10
    swing_direction: Literal["left", "right"] = "left"
    door_type: Literal["single", "double", "sliding"] = "single"
    material: str = "oak_timber"


class WindowSchema(BaseModel):
    """Window opening hosted along a specific wall."""
    id: str
    floor_id: str = "floor_0"
    wall_id: Optional[str] = None
    position: PointXZ
    width: float = 1.40
    height: float = 1.35
    sill_height: float = 0.85
    window_type: Literal["casement", "sliding", "fixed", "picture"] = "casement"
    frame_color: str = "#1E293B"


class RoomSchema(BaseModel):
    """Closed room polygon with floor material and computed areas."""
    id: str
    floor_id: str = "floor_0"
    name: str
    room_type: str = "living"
    area_sqm: float = 0.0
    area_sqft: float = 0.0
    polygon: List[PointXZ] = Field(default_factory=list)
    floor_material: str = "hardwood_oak"
    wall_color: str = "#F8FAFC"
    light_on: bool = True


class FurnitureSchema(BaseModel):
    """Parametric 3D furniture item placed inside a floor."""
    id: str
    floor_id: str = "floor_0"
    room_id: Optional[str] = None
    name: str
    category: str = "living"
    preset: str = "sofa_3seat"
    position: PointXZ
    rotation_y: float = 0.0
    width: float = 1.80
    depth: float = 0.90
    height: float = 0.80
    color: str = "#64748B"


class StairSchema(BaseModel):
    """Staircase connecting floor levels."""
    id: str
    floor_id: str = "floor_0"
    start: PointXZ
    end: PointXZ
    width: float = 1.00
    height: float = 2.80
    risers_count: int = 14
    stair_type: Literal["straight", "l_shaped", "u_shaped"] = "straight"
    material: str = "oak_timber"


class ColumnSchema(BaseModel):
    """Structural column."""
    id: str
    floor_id: str = "floor_0"
    position: PointXZ
    radius_or_size: float = 0.25
    height: float = 2.80
    shape: Literal["square", "round"] = "square"
    material: str = "concrete_smooth"


class FloorSchema(BaseModel):
    """Single building story containing walls, openings, rooms, furniture, stairs, and columns."""
    id: str = "floor_0"
    name: str = "Ground Floor"
    level: int = 0
    elevation: float = 0.0
    height: float = 2.80
    walls: List[WallSchema] = Field(default_factory=list)
    doors: List[DoorSchema] = Field(default_factory=list)
    windows: List[WindowSchema] = Field(default_factory=list)
    rooms: List[RoomSchema] = Field(default_factory=list)
    furniture: List[FurnitureSchema] = Field(default_factory=list)
    stairs: List[StairSchema] = Field(default_factory=list)
    columns: List[ColumnSchema] = Field(default_factory=list)


class RoofSchema(BaseModel):
    """Parametric roof configuration."""
    roof_type: Literal["gable", "hip", "shed", "flat"] = "flat"
    pitch: float = 18.0
    overhang: float = 0.45
    thickness: float = 0.18
    material: str = "slate_shingle"
    visible: bool = False


class SiteSchema(BaseModel):
    """Site & landscape context around the house."""
    plot_width: float = 20.0
    plot_depth: float = 24.0
    has_driveway: bool = True
    has_garden: bool = True
    has_boundary_wall: bool = True


class BuildingSchema(BaseModel):
    """Building-wide structural metadata."""
    total_floors: int = 1
    default_height: float = 2.80
    units: str = "meters"
    roof: RoofSchema = Field(default_factory=RoofSchema)
    site: SiteSchema = Field(default_factory=SiteSchema)


class ScaleCalibrationSchema(BaseModel):
    """Pixel-to-meter calibration state for uploaded 2D floor plans."""
    pixel_distance: float = 100.0
    real_meters: float = 2.0
    meters_per_pixel: float = 0.02
    is_calibrated: bool = False


class VersionCheckpoint(BaseModel):
    """Named project snapshot metadata."""
    id: str
    name: str
    timestamp: int
    change_summary: str = ""


class ArchitecturalModel(BaseModel):
    """Root canonical 2D/3D house model."""
    schema_version: str = "2.0"
    project_id: str = "house_01"
    name: str = "3BHK Modern Residence"
    units: str = "feet"
    unit_system: Literal["metric", "imperial"] = "imperial"
    building: BuildingSchema = Field(default_factory=BuildingSchema)
    calibration: ScaleCalibrationSchema = Field(default_factory=ScaleCalibrationSchema)
    floors: List[FloorSchema] = Field(default_factory=lambda: [FloorSchema()])
    checkpoints: List[VersionCheckpoint] = Field(default_factory=list)
    metadata: Dict[str, Any] = Field(default_factory=dict)
