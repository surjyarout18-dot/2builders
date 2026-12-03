import { create } from 'zustand';
import {
  ArchitecturalModel,
  CADTool,
  Door,
  Floor,
  FurnitureItem,
  HousePresetId,
  LightingPreset,
  PointXZ,
  Roof,
  Room,
  SelectedEntity,
  UnitSystem,
  ViewMode,
  Wall,
  WindowItem,
} from '../types/architectural';
import { HOUSE_PRESETS, createSampleHouse } from '../data/presets';
import { AppPage, DesignFilter, parseRoute } from '../utils/router';
import {
  findWalkablePath,
  isPointInPolygon,
  pointToSegmentDist,
  polygonAreaSqm,
  polygonCentroid,
  solveFloorZeroOverlap,
  validateFurniturePlacement,
  validateOpeningOnWall,
} from '../utils/geometrySolver';

const STORAGE_KEY = '2builders_active_house_v3';
const SESSIONS_KEY = '2builders_design_sessions_v1';

export interface PendingFurnitureSpec {
  name: string;
  category: string;
  preset: string;
  width: number;
  depth: number;
  height: number;
  color: string;
  rotation_y: number;
}

function loadSessionsMap(): Record<string, ArchitecturalModel> {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, ArchitecturalModel>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Ignore storage parse issues
  }
  return {};
}

function persistSessionEntry(model: ArchitecturalModel): Record<string, ArchitecturalModel> {
  const existing = loadSessionsMap();
  const next = { ...existing, [model.project_id]: model };
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(next));
  } catch {
    // Keep only recent 12 sessions if quota is tight
    const trimmed: Record<string, ArchitecturalModel> = {};
    for (const k of Object.keys(next).slice(-12)) trimmed[k] = next[k];
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore quota
    }
    return trimmed;
  }
  return next;
}

function resolveDesignById(
  designId: string,
  sessions: Record<string, ArchitecturalModel>
): ArchitecturalModel | null {
  if (sessions[designId]) return sessions[designId];
  const presetMatch = HOUSE_PRESETS.find(
    (p) => p.id === designId || p.design_id === designId || `preset_${p.id}` === designId
  );
  if (presetMatch) return createSampleHouse(presetMatch.id);
  return null;
}

function pushBrowserPath(path: string, replace = false) {
  if (typeof window === 'undefined') return;
  try {
    if (window.location.pathname === path) return;
    if (replace) window.history.replaceState(null, '', path);
    else window.history.pushState(null, '', path);
  } catch {
    // Ignore history API blocks
  }
}

function loadSavedModel(): ArchitecturalModel {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ArchitecturalModel;
      if (parsed && Array.isArray(parsed.floors) && parsed.floors.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore invalid storage payload
  }
  return createSampleHouse('3bhk');
}

function persistModel(model: ArchitecturalModel): Record<string, ArchitecturalModel> {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(model));
  } catch {
    // Ignore storage quota errors
  }
  return persistSessionEntry(model);
}

function getDefaultSpawnPoint(model: ArchitecturalModel): PointXZ {
  const fl = model.floors[0];
  if (!fl) return { x: 3, z: 3 };
  if (fl.rooms.length > 0) return polygonCentroid(fl.rooms[0].polygon);
  return { x: 3, z: 3 };
}

interface FloorPlanState {
  currentPage: AppPage;
  selectedDesignId: string | null;
  designFilter: DesignFilter;
  savedSessions: Record<string, ArchitecturalModel>;
  model: ArchitecturalModel;
  viewMode: ViewMode;
  activeTool: CADTool;
  activeFloorIndex: number;
  showAllFloors: boolean;
  selectedEntity: SelectedEntity;
  unitSystem: UnitSystem;
  isDollhouseView: boolean;
  isRealisticMode: boolean;
  lightingPreset: LightingPreset;
  isFirstPerson: boolean;
  walkthroughPosition: { x: number; y: number; z: number };
  walkthroughPath: PointXZ[];
  cameraTarget: { x: number; y: number; z: number; posX: number; posY: number; posZ: number } | null;
  underlayImage: string | null;
  underlayByProject: Record<string, string>;
  showUnderlay: boolean;
  conflictMessage: string | null;
  pendingFurniture: PendingFurnitureSpec | null;
  companionEnabled: boolean;
  companionAutoExplore: boolean;
  companionPos: PointXZ;
  companionPath: PointXZ[];
  tapMarker: PointXZ | null;
  isDragging3D: boolean;
  draggingFurnitureId3D: string | null;
  history: ArchitecturalModel[];
  historyIndex: number;

  setCurrentPage: (page: AppPage, opts?: { replaceUrl?: boolean }) => void;
  setDesignFilter: (filter: DesignFilter) => void;
  navigateToPath: (path: string, replace?: boolean) => void;
  openDesignSession: (designId: string, page?: AppPage) => void;
  syncFromBrowserUrl: () => void;
  setViewMode: (mode: ViewMode) => void;
  setActiveTool: (tool: CADTool) => void;
  setActiveFloorIndex: (idx: number) => void;
  toggleShowAllFloors: () => void;
  setSelectedEntity: (entity: SelectedEntity) => void;
  toggleUnitSystem: () => void;
  toggleDollhouseView: () => void;
  toggleRealisticMode: () => void;
  setLightingPreset: (preset: LightingPreset) => void;
  toggleRoofVisibility: () => void;
  updateRoof: (updates: Partial<Roof>) => void;
  toggleFirstPerson: () => void;
  setWalkthroughPosition: (pos: { x: number; y: number; z: number }) => void;
  clearWalkthroughPath: () => void;
  setUnderlayImage: (url: string | null) => void;
  toggleShowUnderlay: () => void;
  clearConflictMessage: () => void;

  toggleRoomLight: (roomId: string) => void;
  setAllRoomLights: (on: boolean) => void;

  setPendingFurniture: (spec: PendingFurnitureSpec | null) => void;
  rotatePendingFurniture: () => void;
  toggleCompanion: () => void;
  toggleCompanionAutoExplore: () => void;
  setCompanionPos: (pt: PointXZ) => void;
  shiftCompanionWaypoint: () => void;
  clearCompanionPath: () => void;
  setDraggingFurniture3D: (id: string | null) => void;
  tapNavigateTo: (pt: PointXZ, moveCamera?: boolean) => void;

  setModel: (model: ArchitecturalModel) => void;
  loadSamplePlan: (kind: HousePresetId) => void;
  navigateToRoom: (roomId: string) => void;
  clearCameraTarget: () => void;

  addWall: (start: PointXZ, end: PointXZ, wallType?: 'exterior' | 'interior') => void;
  addBoxRoom: (p1: PointXZ, p2: PointXZ, name?: string) => void;
  updateWall: (wallId: string, updates: Partial<Wall>) => void;
  addDoorAtPoint: (pt: PointXZ) => boolean;
  updateDoor: (doorId: string, updates: Partial<Door>) => void;
  addWindowAtPoint: (pt: PointXZ) => boolean;
  updateWindow: (winId: string, updates: Partial<WindowItem>) => void;
  updateRoom: (roomId: string, updates: Partial<Room>) => void;
  addFurnitureItem: (item: Omit<FurnitureItem, 'id' | 'floor_id'>) => boolean;
  placePendingFurnitureAt: (pt: PointXZ) => boolean;
  moveFurniturePosition: (id: string, pt: PointXZ) => boolean;
  updateFurniture: (id: string, updates: Partial<FurnitureItem>) => void;
  autoFurnishRoom: (roomId: string) => number;
  addStair: (start: PointXZ, end: PointXZ) => void;
  addColumn: (pt: PointXZ) => void;
  deleteSelected: () => void;

  addFloorLevel: () => void;
  applyScaleCalibration: (pixelDist: number, realMeters: number) => void;
  solveAllOverlaps: () => { mergedWalls: number; splitCrossings: number; adjustedOpenings: number };
  undo: () => void;
  redo: () => void;
}

const initialSessions = loadSessionsMap();
const initialRoute =
  typeof window !== 'undefined'
    ? parseRoute(window.location.pathname)
    : { page: 'landing' as AppPage, designId: null };
const resolvedInitial =
  (initialRoute.designId && resolveDesignById(initialRoute.designId, initialSessions)) || loadSavedModel();
const initialModel = resolvedInitial;
const mergedInitialSessions = persistSessionEntry(initialModel);
if (typeof window !== 'undefined') {
  if (initialRoute.page === 'studio' && !initialRoute.designId) {
    pushBrowserPath(`/studio/${encodeURIComponent(initialModel.project_id)}`, true);
  } else if (initialRoute.canonicalPath && window.location.pathname !== initialRoute.canonicalPath) {
    pushBrowserPath(initialRoute.canonicalPath, true);
  }
}
const initialSpawn = getDefaultSpawnPoint(initialModel);

function commitFloorUpdate(
  state: FloorPlanState,
  updater: (floor: Floor) => Floor,
  autoSolve = true
): Partial<FloorPlanState> {
  const floors = state.model.floors.map((fl, idx) => {
    if (idx !== state.activeFloorIndex) return fl;
    const nextFloor = updater(fl);
    return autoSolve ? solveFloorZeroOverlap(nextFloor).floor : nextFloor;
  });
  const nextModel: ArchitecturalModel = { ...state.model, floors };
  const nextSessions = persistModel(nextModel);
  const nextHist = state.history.slice(0, state.historyIndex + 1).concat(nextModel);
  return {
    model: nextModel,
    savedSessions: nextSessions,
    history: nextHist.slice(-30),
    historyIndex: Math.min(nextHist.length - 1, 29),
    conflictMessage: null,
  };
}

export const useFloorPlanStore = create<FloorPlanState>((set, get) => ({
  currentPage: initialRoute.page,
  selectedDesignId: initialRoute.designId,
  designFilter: initialRoute.filter || 'all',
  savedSessions: mergedInitialSessions,
  model: initialModel,
  viewMode: 'split',
  activeTool: 'select',
  activeFloorIndex: 0,
  showAllFloors: true,
  selectedEntity: { type: null, id: null },
  unitSystem: initialModel.unit_system || 'imperial',
  isDollhouseView: false,
  isRealisticMode: true,
  lightingPreset: 'night',
  isFirstPerson: false,
  walkthroughPosition: { x: initialSpawn.x, y: 1.65, z: initialSpawn.z },
  walkthroughPath: [],
  cameraTarget: null,
  underlayImage: null,
  underlayByProject: {},
  showUnderlay: true,
  conflictMessage: null,
  pendingFurniture: null,
  companionEnabled: true,
  companionAutoExplore: true,
  companionPos: initialSpawn,
  companionPath: [],
  tapMarker: null,
  isDragging3D: false,
  draggingFurnitureId3D: null,
  history: [initialModel],
  historyIndex: 0,

  setCurrentPage: (page, opts) => {
    const id = get().model.project_id;
    const path =
      page === 'landing' ? '/' : page === 'designs' ? '/designs' : `/studio/${encodeURIComponent(id)}`;
    pushBrowserPath(path, Boolean(opts?.replaceUrl));
    set({
      currentPage: page,
      selectedDesignId: page === 'designs' ? get().selectedDesignId : null,
    });
  },
  setDesignFilter: (filter) => set({ designFilter: filter }),
  openDesignSession: (designId, page = 'studio') => {
    const s = get();
    const found =
      designId === s.model.project_id ? s.model : resolveDesignById(designId, s.savedSessions);
    if (found) {
      if (found.project_id !== s.model.project_id) {
        s.setModel(found);
      }
      const urlPath =
        page === 'designs'
          ? `/designs/${encodeURIComponent(found.project_id)}`
          : `/studio/${encodeURIComponent(found.project_id)}`;
      pushBrowserPath(urlPath);
      set({ currentPage: page, selectedDesignId: found.project_id });
    } else {
      const urlPath = page === 'designs' ? '/designs' : `/studio/${encodeURIComponent(s.model.project_id)}`;
      pushBrowserPath(urlPath);
      set({ currentPage: page, selectedDesignId: designId });
    }
  },
  navigateToPath: (path, replace = false) => {
    const parsed = parseRoute(path);
    const targetPath =
      parsed.page === 'studio' && !parsed.designId
        ? `/studio/${encodeURIComponent(get().model.project_id)}`
        : parsed.canonicalPath || path;
    pushBrowserPath(targetPath, replace);
    get().syncFromBrowserUrl();
  },
  syncFromBrowserUrl: () => {
    if (typeof window === 'undefined') return;
    const parsed = parseRoute(window.location.pathname);
    const s = get();
    if (parsed.page === 'studio' && !parsed.designId) {
      pushBrowserPath(`/studio/${encodeURIComponent(s.model.project_id)}`, true);
    } else if (parsed.canonicalPath && window.location.pathname !== parsed.canonicalPath) {
      pushBrowserPath(parsed.canonicalPath, true);
    }
    if (parsed.designId) {
      const found =
        parsed.designId === s.model.project_id
          ? s.model
          : resolveDesignById(parsed.designId, s.savedSessions);
      if (found && found.project_id !== s.model.project_id) {
        s.setModel(found);
      }
    }
    set({
      currentPage: parsed.page,
      selectedDesignId: parsed.designId,
      designFilter: parsed.filter || s.designFilter,
    });
  },
  setViewMode: (mode) => set({ viewMode: mode, isFirstPerson: mode === 'walkthrough' }),
  setActiveTool: (tool) => set({ activeTool: tool, conflictMessage: null, pendingFurniture: null }),
  setActiveFloorIndex: (idx) =>
    set((s) => {
      const fl = s.model.floors[idx] || s.model.floors[0];
      const spawn = fl?.rooms[0] ? polygonCentroid(fl.rooms[0].polygon) : { x: 3, z: 3 };
      return {
        activeFloorIndex: idx,
        selectedEntity: { type: null, id: null },
        companionPos: spawn,
        companionPath: [],
        walkthroughPath: [],
      };
    }),
  toggleShowAllFloors: () => set((s) => ({ showAllFloors: !s.showAllFloors })),
  setSelectedEntity: (entity) => set({ selectedEntity: entity }),
  toggleUnitSystem: () =>
    set((s) => {
      const next: UnitSystem = s.unitSystem === 'imperial' ? 'metric' : 'imperial';
      const nextModel = { ...s.model, unit_system: next };
      persistModel(nextModel);
      return { unitSystem: next, model: nextModel };
    }),
  toggleDollhouseView: () => set((s) => ({ isDollhouseView: !s.isDollhouseView })),
  toggleRealisticMode: () => set((s) => ({ isRealisticMode: !s.isRealisticMode })),
  setLightingPreset: (preset) => set({ lightingPreset: preset }),
  toggleRoofVisibility: () =>
    set((s) => {
      const nextVisible = !s.model.building.roof.visible;
      const nextModel: ArchitecturalModel = {
        ...s.model,
        building: {
          ...s.model.building,
          roof: { ...s.model.building.roof, visible: nextVisible },
        },
      };
      persistModel(nextModel);
      return {
        model: nextModel,
        isDollhouseView: nextVisible ? false : s.isDollhouseView,
      };
    }),
  updateRoof: (updates) =>
    set((s) => {
      const nextModel: ArchitecturalModel = {
        ...s.model,
        building: {
          ...s.model.building,
          roof: { ...s.model.building.roof, ...updates },
        },
      };
      persistModel(nextModel);
      return {
        model: nextModel,
        isDollhouseView: updates.visible ? false : s.isDollhouseView,
      };
    }),
  toggleFirstPerson: () =>
    set((s) => ({
      isFirstPerson: !s.isFirstPerson,
      viewMode: !s.isFirstPerson ? 'walkthrough' : '3d',
      walkthroughPath: [],
    })),
  setWalkthroughPosition: (pos) => set({ walkthroughPosition: pos }),
  clearWalkthroughPath: () => set({ walkthroughPath: [] }),
  setUnderlayImage: (url) =>
    set((s) => {
      const nextMap = { ...s.underlayByProject };
      if (url) nextMap[s.model.project_id] = url;
      else delete nextMap[s.model.project_id];
      return { underlayImage: url, underlayByProject: nextMap, showUnderlay: true };
    }),
  toggleShowUnderlay: () => set((s) => ({ showUnderlay: !s.showUnderlay })),
  clearConflictMessage: () => set({ conflictMessage: null }),

  toggleRoomLight: (roomId) =>
    set((s) =>
      commitFloorUpdate(
        s,
        (fl) => ({
          ...fl,
          rooms: fl.rooms.map((r) =>
            r.id === roomId ? { ...r, light_on: r.light_on === false ? true : false } : r
          ),
        }),
        false
      )
    ),

  setAllRoomLights: (on) =>
    set((s) =>
      commitFloorUpdate(
        s,
        (fl) => ({
          ...fl,
          rooms: fl.rooms.map((r) => ({ ...r, light_on: on })),
        }),
        false
      )
    ),

  setPendingFurniture: (spec) => set({ pendingFurniture: spec, activeTool: 'select', conflictMessage: null }),
  rotatePendingFurniture: () =>
    set((s) =>
      s.pendingFurniture
        ? {
            pendingFurniture: {
              ...s.pendingFurniture,
              rotation_y: (s.pendingFurniture.rotation_y + Math.PI / 4) % (Math.PI * 2),
            },
          }
        : s
    ),
  toggleCompanion: () => set((s) => ({ companionEnabled: !s.companionEnabled })),
  toggleCompanionAutoExplore: () => set((s) => ({ companionAutoExplore: !s.companionAutoExplore })),
  setCompanionPos: (pt) => set({ companionPos: pt }),
  shiftCompanionWaypoint: () =>
    set((s) => {
      const next = s.companionPath.slice(1);
      return { companionPath: next, tapMarker: next.length === 0 ? null : s.tapMarker };
    }),
  clearCompanionPath: () => set({ companionPath: [], tapMarker: null }),
  setDraggingFurniture3D: (id) =>
    set({ draggingFurnitureId3D: id, isDragging3D: id !== null }),

  tapNavigateTo: (pt, moveCamera = false) => {
    const s = get();
    const fl = s.model.floors[s.activeFloorIndex] || s.model.floors[0];
    if (!fl) return;
    const startPt = s.isFirstPerson
      ? { x: s.walkthroughPosition.x, z: s.walkthroughPosition.z }
      : s.companionPos;
    const path = findWalkablePath(startPt, pt, fl.walls, fl.doors, fl.rooms);

    if (path.length === 0) {
      set({
        companionPath: [],
        walkthroughPath: [],
        tapMarker: null,
        conflictMessage: 'No doorway connects that area — add a door to walk through walls.',
      });
      return;
    }

    const updates: Partial<FloorPlanState> = {
      companionPath: path,
      tapMarker: pt,
      conflictMessage: null,
    };
    if (s.isFirstPerson) {
      updates.walkthroughPath = path;
    } else if (moveCamera) {
      updates.cameraTarget = {
        x: pt.x,
        y: fl.elevation + 0.5,
        z: pt.z,
        posX: pt.x + 5.5,
        posY: fl.elevation + 5.5,
        posZ: pt.z + 5.5,
      };
    }
    set(updates);
  },

  setModel: (model) => {
    const solvedFloors = model.floors.map((fl) => ({
      ...solveFloorZeroOverlap(fl).floor,
      rooms: fl.rooms.map((r) => ({ ...r, light_on: r.light_on ?? true })),
    }));
    const cleaned: ArchitecturalModel = {
      ...model,
      unit_system: model.unit_system || 'imperial',
      building: {
        ...model.building,
        roof: { ...model.building.roof, roof_type: model.building.roof?.roof_type || 'flat' },
      },
      floors: solvedFloors,
    };
    const spawn = getDefaultSpawnPoint(cleaned);
    const nextSessions = persistModel(cleaned);
    const isPreset = cleaned.project_id.startsWith('preset_');
    const prevState = get();
    const mappedUnderlay = isPreset
      ? null
      : prevState.underlayByProject[cleaned.project_id] ??
        (cleaned.project_id !== prevState.model.project_id ? null : prevState.underlayImage);
    set({
      model: cleaned,
      savedSessions: nextSessions,
      underlayImage: mappedUnderlay,
      unitSystem: cleaned.unit_system,
      activeFloorIndex: 0,
      selectedEntity: { type: null, id: null },
      companionPos: spawn,
      companionPath: [],
      walkthroughPosition: { x: spawn.x, y: 1.65, z: spawn.z },
      walkthroughPath: [],
      tapMarker: null,
      history: [cleaned],
      historyIndex: 0,
      conflictMessage: null,
    });
  },

  loadSamplePlan: (kind) => {
    set({ underlayImage: null });
    const sample = createSampleHouse(kind);
    get().setModel(sample);
  },

  navigateToRoom: (roomId) => {
    const state = get();
    const floor = state.model.floors[state.activeFloorIndex] || state.model.floors[0];
    if (!floor) return;
    const room = floor.rooms.find((r) => r.id === roomId);
    if (!room || room.polygon.length === 0) return;
    const c = polygonCentroid(room.polygon);
    const startPt = state.isFirstPerson
      ? { x: state.walkthroughPosition.x, z: state.walkthroughPosition.z }
      : state.companionPos;
    const path = findWalkablePath(startPt, c, floor.walls, floor.doors, floor.rooms);

    set({
      selectedEntity: { type: 'room', id: room.id },
      companionPath: path,
      tapMarker: c,
      walkthroughPath: state.isFirstPerson ? path : [],
      cameraTarget: state.isFirstPerson
        ? null
        : {
            x: c.x,
            y: floor.elevation + 0.5,
            z: c.z,
            posX: c.x + 5.5,
            posY: floor.elevation + 5.5,
            posZ: c.z + 5.5,
          },
    });
  },

  clearCameraTarget: () => set({ cameraTarget: null }),

  addWall: (start, end, wallType = 'interior') => {
    if (Math.hypot(end.x - start.x, end.z - start.z) < 0.2) return;
    set((s) =>
      commitFloorUpdate(s, (fl) => ({
        ...fl,
        walls: [
          ...fl.walls,
          {
            id: `w_${Date.now().toString(36)}`,
            floor_id: fl.id,
            start: { x: Number(start.x.toFixed(3)), z: Number(start.z.toFixed(3)) },
            end: { x: Number(end.x.toFixed(3)), z: Number(end.z.toFixed(3)) },
            thickness: wallType === 'exterior' ? 0.24 : 0.15,
            height: fl.height,
            wall_type: wallType,
            material_ext: 'stucco_white',
            material_int: 'drywall_warm',
          },
        ],
      }))
    );
  },

  addBoxRoom: (p1, p2, name) => {
    const minX = Number(Math.min(p1.x, p2.x).toFixed(3));
    const maxX = Number(Math.max(p1.x, p2.x).toFixed(3));
    const minZ = Number(Math.min(p1.z, p2.z).toFixed(3));
    const maxZ = Number(Math.max(p1.z, p2.z).toFixed(3));
    if (maxX - minX < 1.0 || maxZ - minZ < 1.0) return;

    set((s) =>
      commitFloorUpdate(s, (fl) => {
        const ts = Date.now().toString(36);
        const newWalls: Wall[] = [
          { id: `w_${ts}_n`, floor_id: fl.id, start: { x: minX, z: minZ }, end: { x: maxX, z: minZ }, thickness: 0.2, height: fl.height, wall_type: 'exterior' },
          { id: `w_${ts}_e`, floor_id: fl.id, start: { x: maxX, z: minZ }, end: { x: maxX, z: maxZ }, thickness: 0.2, height: fl.height, wall_type: 'exterior' },
          { id: `w_${ts}_s`, floor_id: fl.id, start: { x: maxX, z: maxZ }, end: { x: minX, z: maxZ }, thickness: 0.2, height: fl.height, wall_type: 'exterior' },
          { id: `w_${ts}_w`, floor_id: fl.id, start: { x: minX, z: maxZ }, end: { x: minX, z: minZ }, thickness: 0.2, height: fl.height, wall_type: 'exterior' },
        ];
        const poly = [
          { x: minX, z: minZ },
          { x: maxX, z: minZ },
          { x: maxX, z: maxZ },
          { x: minX, z: maxZ },
        ];
        const area = Number(polygonAreaSqm(poly).toFixed(2));
        const newRoom: Room = {
          id: `rm_${ts}`,
          floor_id: fl.id,
          name: name || `Room ${fl.rooms.length + 1}`,
          room_type: 'living',
          area_sqm: area,
          area_sqft: Number((area * 10.7639).toFixed(1)),
          polygon: poly,
          floor_material: 'hardwood_oak',
          wall_color: '#F8FAFC',
          light_on: true,
        };
        return {
          ...fl,
          walls: [...fl.walls, ...newWalls],
          rooms: [...fl.rooms, newRoom],
        };
      })
    );
  },

  updateWall: (wallId, updates) =>
    set((s) =>
      commitFloorUpdate(s, (fl) => ({
        ...fl,
        walls: fl.walls.map((w) => (w.id === wallId ? { ...w, ...updates } : w)),
      }))
    ),

  addDoorAtPoint: (pt) => {
    const s = get();
    const fl = s.model.floors[s.activeFloorIndex] || s.model.floors[0];
    if (!fl || fl.walls.length === 0) return false;

    let bestWall: Wall | null = null;
    let bestDist = 0.7;
    for (const w of fl.walls) {
      const hit = pointToSegmentDist(pt.x, pt.z, w.start.x, w.start.z, w.end.x, w.end.z);
      if (hit.dist < bestDist) {
        bestDist = hit.dist;
        bestWall = w;
      }
    }
    if (!bestWall) {
      set({ conflictMessage: 'Click closer to a wall to place a door.' });
      return false;
    }

    const len = Math.hypot(bestWall.end.x - bestWall.start.x, bestWall.end.z - bestWall.start.z);
    const ux = (bestWall.end.x - bestWall.start.x) / len;
    const uz = (bestWall.end.z - bestWall.start.z) / len;
    const sProj = (pt.x - bestWall.start.x) * ux + (pt.z - bestWall.start.z) * uz;
    const width = 0.9;
    const check = validateOpeningOnWall(bestWall, fl.walls, fl.doors, fl.windows, sProj, width);
    if (!check.valid) {
      set({ conflictMessage: check.reason || 'Door overlaps another opening or corner.' });
      return false;
    }

    const pos = {
      x: Number((bestWall.start.x + ux * check.clampedS).toFixed(3)),
      z: Number((bestWall.start.z + uz * check.clampedS).toFixed(3)),
    };
    set((st) =>
      commitFloorUpdate(
        st,
        (f) => ({
          ...f,
          doors: [
            ...f.doors,
            {
              id: `d_${Date.now().toString(36)}`,
              floor_id: f.id,
              wall_id: bestWall!.id,
              position: pos,
              width,
              height: Math.min(2.1, bestWall!.height - 0.15),
              swing_direction: 'left',
              door_type: 'single',
            },
          ],
        }),
        false
      )
    );
    return true;
  },

  updateDoor: (doorId, updates) =>
    set((s) =>
      commitFloorUpdate(s, (fl) => ({
        ...fl,
        doors: fl.doors.map((d) => (d.id === doorId ? { ...d, ...updates } : d)),
      }))
    ),

  addWindowAtPoint: (pt) => {
    const s = get();
    const fl = s.model.floors[s.activeFloorIndex] || s.model.floors[0];
    if (!fl || fl.walls.length === 0) return false;

    let bestWall: Wall | null = null;
    let bestDist = 0.7;
    for (const w of fl.walls) {
      const hit = pointToSegmentDist(pt.x, pt.z, w.start.x, w.start.z, w.end.x, w.end.z);
      if (hit.dist < bestDist) {
        bestDist = hit.dist;
        bestWall = w;
      }
    }
    if (!bestWall) {
      set({ conflictMessage: 'Click closer to a wall to place a window.' });
      return false;
    }

    const len = Math.hypot(bestWall.end.x - bestWall.start.x, bestWall.end.z - bestWall.start.z);
    const ux = (bestWall.end.x - bestWall.start.x) / len;
    const uz = (bestWall.end.z - bestWall.start.z) / len;
    const sProj = (pt.x - bestWall.start.x) * ux + (pt.z - bestWall.start.z) * uz;
    const width = 1.4;
    const check = validateOpeningOnWall(bestWall, fl.walls, fl.doors, fl.windows, sProj, width);
    if (!check.valid) {
      set({ conflictMessage: check.reason || 'Window overlaps another opening or corner.' });
      return false;
    }

    const pos = {
      x: Number((bestWall.start.x + ux * check.clampedS).toFixed(3)),
      z: Number((bestWall.start.z + uz * check.clampedS).toFixed(3)),
    };
    set((st) =>
      commitFloorUpdate(
        st,
        (f) => ({
          ...f,
          windows: [
            ...f.windows,
            {
              id: `win_${Date.now().toString(36)}`,
              floor_id: f.id,
              wall_id: bestWall!.id,
              position: pos,
              width,
              height: 1.35,
              sill_height: 0.85,
              window_type: 'casement',
            },
          ],
        }),
        false
      )
    );
    return true;
  },

  updateWindow: (winId, updates) =>
    set((s) =>
      commitFloorUpdate(s, (fl) => ({
        ...fl,
        windows: fl.windows.map((w) => (w.id === winId ? { ...w, ...updates } : w)),
      }))
    ),

  updateRoom: (roomId, updates) =>
    set((s) =>
      commitFloorUpdate(
        s,
        (fl) => ({
          ...fl,
          rooms: fl.rooms.map((r) => (r.id === roomId ? { ...r, ...updates } : r)),
        }),
        false
      )
    ),

  addFurnitureItem: (item) => {
    const s = get();
    const fl = s.model.floors[s.activeFloorIndex] || s.model.floors[0];
    if (!fl) return false;
    const check = validateFurniturePlacement(item, fl.walls, fl.furniture);
    if (!check.valid) {
      set({ conflictMessage: check.reason || 'Furniture overlaps a wall or existing item.' });
      return false;
    }
    const newId = `furn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    set((st) => ({
      ...commitFloorUpdate(
        st,
        (f) => ({
          ...f,
          furniture: [...f.furniture, { ...item, id: newId, floor_id: f.id }],
        }),
        false
      ),
      selectedEntity: { type: 'furniture', id: newId },
    }));
    return true;
  },

  placePendingFurnitureAt: (pt) => {
    const s = get();
    const spec = s.pendingFurniture;
    if (!spec) return false;
    const fl = s.model.floors[s.activeFloorIndex] || s.model.floors[0];
    if (!fl) return false;

    const room = fl.rooms.find((r) => isPointInPolygon(pt.x, pt.z, r.polygon));
    const ok = get().addFurnitureItem({
      room_id: room?.id || null,
      name: spec.name,
      category: spec.category,
      preset: spec.preset,
      position: { x: Number(pt.x.toFixed(2)), z: Number(pt.z.toFixed(2)) },
      rotation_y: spec.rotation_y,
      width: spec.width,
      depth: spec.depth,
      height: spec.height,
      color: spec.color,
    });
    if (ok) set({ pendingFurniture: null });
    return ok;
  },

  moveFurniturePosition: (id, pt) => {
    const s = get();
    const fl = s.model.floors[s.activeFloorIndex] || s.model.floors[0];
    if (!fl) return false;
    const target = fl.furniture.find((f) => f.id === id);
    if (!target) return false;
    const check = validateFurniturePlacement({ ...target, position: pt }, fl.walls, fl.furniture);
    if (!check.valid) return false;

    set((st) =>
      commitFloorUpdate(
        st,
        (f) => ({
          ...f,
          furniture: f.furniture.map((item) =>
            item.id === id
              ? { ...item, position: { x: Number(pt.x.toFixed(2)), z: Number(pt.z.toFixed(2)) } }
              : item
          ),
        }),
        false
      )
    );
    return true;
  },

  updateFurniture: (id, updates) =>
    set((s) =>
      commitFloorUpdate(
        s,
        (fl) => ({
          ...fl,
          furniture: fl.furniture.map((f) => (f.id === id ? { ...f, ...updates } : f)),
        }),
        false
      )
    ),

  autoFurnishRoom: (roomId) => {
    const s = get();
    const fl = s.model.floors[s.activeFloorIndex] || s.model.floors[0];
    if (!fl) return 0;
    const room = fl.rooms.find((r) => r.id === roomId);
    if (!room || room.polygon.length < 3) return 0;
    const c = polygonCentroid(room.polygon);
    const presetsByType: Record<string, PendingFurnitureSpec[]> = {
      living: [
        { name: '3-Seat Sofa', category: 'living', preset: 'sofa_3seat', width: 2.0, depth: 0.88, height: 0.82, color: '#3B82F6', rotation_y: 0 },
        { name: 'Coffee Table', category: 'living', preset: 'coffee_table', width: 1.1, depth: 0.65, height: 0.42, color: '#92400E', rotation_y: 0 },
        { name: 'Indoor Plant', category: 'decor', preset: 'plant_pot', width: 0.5, depth: 0.5, height: 1.2, color: '#15803D', rotation_y: 0 },
      ],
      bedroom: [
        { name: 'Queen Bed', category: 'bedroom', preset: 'queen_bed', width: 1.6, depth: 2.0, height: 0.92, color: '#CBD5E1', rotation_y: 0 },
        { name: 'Wardrobe', category: 'bedroom', preset: 'wardrobe', width: 1.4, depth: 0.6, height: 2.0, color: '#785134', rotation_y: 0 },
      ],
      kitchen: [
        { name: 'Kitchen Counter', category: 'kitchen', preset: 'kitchen_counter', width: 2.0, depth: 0.65, height: 0.9, color: '#E2E8F0', rotation_y: 0 },
        { name: 'Dining Table', category: 'dining', preset: 'dining_table', width: 1.4, depth: 0.9, height: 0.76, color: '#92400E', rotation_y: 0 },
      ],
      bathroom: [
        { name: 'Bath Vanity', category: 'bathroom', preset: 'toilet_vanity', width: 1.0, depth: 0.55, height: 0.85, color: '#F1F5F9', rotation_y: 0 },
      ],
      office: [
        { name: 'Study Desk', category: 'office', preset: 'office_desk', width: 1.4, depth: 0.75, height: 0.76, color: '#64748B', rotation_y: 0 },
      ],
    };
    const specs = presetsByType[room.room_type] || presetsByType.living;
    const offsets = [
      [0, 0], [0, 1.2], [1.2, 0], [-1.2, 0], [0, -1.2], [1.4, 1.2], [-1.4, -1.2],
    ];
    let placedCount = 0;
    for (const sp of specs) {
      for (const [dx, dz] of offsets) {
        const pt = { x: c.x + dx, z: c.z + dz };
        if (!isPointInPolygon(pt.x, pt.z, room.polygon)) continue;
        if (
          get().addFurnitureItem({
            room_id: room.id,
            name: sp.name,
            category: sp.category,
            preset: sp.preset,
            position: pt,
            rotation_y: sp.rotation_y,
            width: sp.width,
            depth: sp.depth,
            height: sp.height,
            color: sp.color,
          })
        ) {
          placedCount++;
          break;
        }
      }
    }
    return placedCount;
  },

  addStair: (start, end) => {
    if (Math.hypot(end.x - start.x, end.z - start.z) < 0.8) return;
    set((s) =>
      commitFloorUpdate(s, (fl) => ({
        ...fl,
        stairs: [
          ...fl.stairs,
          {
            id: `st_${Date.now().toString(36)}`,
            floor_id: fl.id,
            start,
            end,
            width: 1.0,
            height: fl.height,
            risers_count: 14,
            stair_type: 'straight',
          },
        ],
      }), false)
    );
  },

  addColumn: (pt) =>
    set((s) =>
      commitFloorUpdate(s, (fl) => ({
        ...fl,
        columns: [
          ...fl.columns,
          {
            id: `col_${Date.now().toString(36)}`,
            floor_id: fl.id,
            position: pt,
            radius_or_size: 0.25,
            height: fl.height,
            shape: 'square',
          },
        ],
      }), false)
    ),

  deleteSelected: () => {
    const sel = get().selectedEntity;
    if (!sel.type || !sel.id) return;
    set((s) => ({
      ...commitFloorUpdate(
        s,
        (fl) => ({
          ...fl,
          walls: sel.type === 'wall' ? fl.walls.filter((w) => w.id !== sel.id) : fl.walls,
          doors:
            sel.type === 'door'
              ? fl.doors.filter((d) => d.id !== sel.id)
              : sel.type === 'wall'
              ? fl.doors.filter((d) => d.wall_id !== sel.id)
              : fl.doors,
          windows:
            sel.type === 'window'
              ? fl.windows.filter((w) => w.id !== sel.id)
              : sel.type === 'wall'
              ? fl.windows.filter((w) => w.wall_id !== sel.id)
              : fl.windows,
          rooms: sel.type === 'room' ? fl.rooms.filter((r) => r.id !== sel.id) : fl.rooms,
          furniture: sel.type === 'furniture' ? fl.furniture.filter((f) => f.id !== sel.id) : fl.furniture,
          stairs: sel.type === 'stair' ? fl.stairs.filter((st) => st.id !== sel.id) : fl.stairs,
          columns: sel.type === 'column' ? fl.columns.filter((c) => c.id !== sel.id) : fl.columns,
        }),
        false
      ),
      selectedEntity: { type: null, id: null },
    }));
  },

  addFloorLevel: () =>
    set((s) => {
      const lower = s.model.floors[s.model.floors.length - 1];
      const nextLevel = s.model.floors.length;
      const elevation = lower ? Number((lower.elevation + lower.height).toFixed(3)) : 0;
      const newFloorId = `floor_${nextLevel}`;
      const newFloor: Floor = {
        id: newFloorId,
        name: nextLevel === 1 ? 'First Floor' : `Level ${nextLevel}`,
        level: nextLevel,
        elevation,
        height: 2.7,
        walls: (lower?.walls || []).filter((w) => w.wall_type === 'exterior').map((w, i) => ({
          ...w,
          id: `${newFloorId}_w_${i}`,
          floor_id: newFloorId,
          height: 2.7,
        })),
        doors: [],
        windows: [],
        rooms: [],
        furniture: [],
        stairs: [],
        columns: [],
      };
      const nextModel: ArchitecturalModel = {
        ...s.model,
        building: { ...s.model.building, total_floors: s.model.floors.length + 1 },
        floors: [...s.model.floors, newFloor],
      };
      persistModel(nextModel);
      return { model: nextModel, activeFloorIndex: nextLevel };
    }),

  applyScaleCalibration: (pixelDist, realMeters) =>
    set((s) => {
      if (pixelDist <= 0 || realMeters <= 0) return s;
      const factor = realMeters / Math.max(0.01, pixelDist);
      const floors = s.model.floors.map((fl) => ({
        ...fl,
        walls: fl.walls.map((w) => ({
          ...w,
          start: { x: Number((w.start.x * factor).toFixed(3)), z: Number((w.start.z * factor).toFixed(3)) },
          end: { x: Number((w.end.x * factor).toFixed(3)), z: Number((w.end.z * factor).toFixed(3)) },
        })),
        doors: fl.doors.map((d) => ({
          ...d,
          position: { x: Number((d.position.x * factor).toFixed(3)), z: Number((d.position.z * factor).toFixed(3)) },
        })),
        windows: fl.windows.map((w) => ({
          ...w,
          position: { x: Number((w.position.x * factor).toFixed(3)), z: Number((w.position.z * factor).toFixed(3)) },
        })),
        rooms: fl.rooms.map((r) => {
          const poly = r.polygon.map((p) => ({ x: Number((p.x * factor).toFixed(3)), z: Number((p.z * factor).toFixed(3)) }));
          const area = Number(polygonAreaSqm(poly).toFixed(2));
          return { ...r, polygon: poly, area_sqm: area, area_sqft: Number((area * 10.7639).toFixed(1)) };
        }),
      }));
      const nextModel = {
        ...s.model,
        calibration: {
          pixel_distance: pixelDist,
          real_meters: realMeters,
          meters_per_pixel: Number((s.model.calibration.meters_per_pixel * factor).toFixed(5)),
          is_calibrated: true,
        },
        floors,
      };
      persistModel(nextModel);
      return { model: nextModel };
    }),

  solveAllOverlaps: () => {
    const s = get();
    let mergedWalls = 0;
    let splitCrossings = 0;
    let adjustedOpenings = 0;
    const floors = s.model.floors.map((fl) => {
      const res = solveFloorZeroOverlap(fl);
      mergedWalls += res.stats.mergedWalls;
      splitCrossings += res.stats.splitCrossings;
      adjustedOpenings += res.stats.adjustedOpenings;
      return res.floor;
    });
    const nextModel = { ...s.model, floors };
    persistModel(nextModel);
    set({ model: nextModel, conflictMessage: null });
    return { mergedWalls, splitCrossings, adjustedOpenings };
  },

  undo: () =>
    set((s) => {
      if (s.historyIndex <= 0) return s;
      const idx = s.historyIndex - 1;
      const m = s.history[idx];
      persistModel(m);
      return { model: m, historyIndex: idx, selectedEntity: { type: null, id: null } };
    }),

  redo: () =>
    set((s) => {
      if (s.historyIndex >= s.history.length - 1) return s;
      const idx = s.historyIndex + 1;
      const m = s.history[idx];
      persistModel(m);
      return { model: m, historyIndex: idx, selectedEntity: { type: null, id: null } };
    }),
}));
