export interface PointXZ {
  x: number;
  z: number;
}

export type WallType = 'exterior' | 'interior';
export type DoorType = 'single' | 'double' | 'sliding';
export type WindowType = 'casement' | 'sliding' | 'fixed' | 'picture';
export type RoofType = 'gable' | 'hip' | 'shed' | 'flat';
export type StairType = 'straight' | 'l_shaped' | 'u_shaped';
export type ViewMode = 'split' | '2d' | '3d' | 'walkthrough';
export type UnitSystem = 'metric' | 'imperial';
export type LightingPreset = 'morning' | 'day' | 'golden' | 'night';

export type CADTool =
  | 'select'
  | 'wall'
  | 'rect_room'
  | 'door'
  | 'window'
  | 'stair'
  | 'column'
  | 'measure';

export interface Wall {
  id: string;
  floor_id: string;
  start: PointXZ;
  end: PointXZ;
  thickness: number;
  height: number;
  wall_type: WallType;
  material_ext?: string;
  material_int?: string;
  color?: string;
}

export interface Door {
  id: string;
  floor_id: string;
  wall_id?: string | null;
  position: PointXZ;
  width: number;
  height: number;
  swing_direction: 'left' | 'right';
  door_type: DoorType;
  material?: string;
}

export interface WindowItem {
  id: string;
  floor_id: string;
  wall_id?: string | null;
  position: PointXZ;
  width: number;
  height: number;
  sill_height: number;
  window_type: WindowType;
  frame_color?: string;
}

export interface Room {
  id: string;
  floor_id: string;
  name: string;
  room_type: string;
  area_sqm: number;
  area_sqft: number;
  polygon: PointXZ[];
  floor_material: string;
  wall_color: string;
  light_on?: boolean;
}

export interface FurnitureItem {
  id: string;
  floor_id: string;
  room_id?: string | null;
  name: string;
  category: string;
  preset: string;
  position: PointXZ;
  rotation_y: number;
  width: number;
  depth: number;
  height: number;
  color?: string;
}

export interface Stair {
  id: string;
  floor_id: string;
  start: PointXZ;
  end: PointXZ;
  width: number;
  height: number;
  risers_count: number;
  stair_type: StairType;
  material?: string;
}

export interface Column {
  id: string;
  floor_id: string;
  position: PointXZ;
  radius_or_size: number;
  height: number;
  shape: 'square' | 'round';
  material?: string;
}

export interface Floor {
  id: string;
  name: string;
  level: number;
  elevation: number;
  height: number;
  walls: Wall[];
  doors: Door[];
  windows: WindowItem[];
  rooms: Room[];
  furniture: FurnitureItem[];
  stairs: Stair[];
  columns: Column[];
}

export interface Roof {
  roof_type: RoofType;
  pitch: number;
  overhang: number;
  thickness: number;
  material: string;
  visible: boolean;
}

export interface Site {
  plot_width: number;
  plot_depth: number;
  has_driveway: boolean;
  has_garden: boolean;
  has_boundary_wall: boolean;
}

export interface Building {
  total_floors: number;
  default_height: number;
  units: string;
  roof: Roof;
  site: Site;
}

export interface ScaleCalibration {
  pixel_distance: number;
  real_meters: number;
  meters_per_pixel: number;
  is_calibrated: boolean;
}

export interface VersionCheckpoint {
  id: string;
  name: string;
  timestamp: number;
  change_summary: string;
}

export interface ArchitecturalModel {
  schema_version: string;
  project_id: string;
  name: string;
  units: string;
  unit_system: UnitSystem;
  building: Building;
  calibration: ScaleCalibration;
  floors: Floor[];
  checkpoints: VersionCheckpoint[];
  metadata?: Record<string, unknown>;
}

export interface SelectedEntity {
  type: 'wall' | 'door' | 'window' | 'room' | 'furniture' | 'stair' | 'column' | null;
  id: string | null;
}

export type HousePresetId = '3bhk' | '4bhk' | '5bhk' | 'villa_courtyard' | 'villa_estate';

export interface HousePresetSpec {
  id: HousePresetId;
  design_id?: string;
  title: string;
  subtitle: string;
  style?: string;
  estimate?: string;
  featured?: boolean;
  highlights?: string[];
  bedrooms: number;
  bathrooms: number;
  floors: number;
  area_sqft: number;
  roof_type: RoofType;
}

export interface OverlapReport {
  merged_walls: number;
  split_crossings: number;
  opening_adjustments: number;
  room_fixes: number;
  furniture_fixes: number;
}
