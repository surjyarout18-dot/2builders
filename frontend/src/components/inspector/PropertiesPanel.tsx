import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Home, Navigation, Sparkles, Trash2 } from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { RoofType } from '../../types/architectural';

export const PropertiesPanel: React.FC<{ onOpenFurniture: () => void }> = ({ onOpenFurniture }) => {
  const {
    model,
    activeFloorIndex,
    selectedEntity,
    updateWall,
    updateDoor,
    updateWindow,
    updateRoom,
    updateFurniture,
    updateRoof,
    deleteSelected,
    autoFurnishRoom,
    navigateToRoom,
    companionAutoExplore,
    toggleCompanionAutoExplore,
  } = useFloorPlanStore();

  const [collapsed, setCollapsed] = useState(false);
  const floor = model.floors[activeFloorIndex] || model.floors[0];
  if (!floor) return null;

  if (collapsed) {
    return (
      <div className="flex flex-col items-center border-l border-[#1F2942] bg-[#0B101D] p-2">
        <button
          onClick={() => setCollapsed(false)}
          title="Expand Inspector"
          className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const wall = selectedEntity.type === 'wall' ? floor.walls.find((w) => w.id === selectedEntity.id) : null;
  const door = selectedEntity.type === 'door' ? floor.doors.find((d) => d.id === selectedEntity.id) : null;
  const win = selectedEntity.type === 'window' ? floor.windows.find((w) => w.id === selectedEntity.id) : null;
  const room = selectedEntity.type === 'room' ? floor.rooms.find((r) => r.id === selectedEntity.id) : null;
  const furn = selectedEntity.type === 'furniture' ? floor.furniture.find((f) => f.id === selectedEntity.id) : null;

  return (
    <aside className="w-72 shrink-0 border-l border-[#1F2942] bg-[#0B101D] flex flex-col overflow-y-auto">
      <div className="flex items-center justify-between border-b border-[#1F2942] px-4 py-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
          {selectedEntity.type ? `${selectedEntity.type} Inspector` : 'House & Roof Settings'}
        </span>
        <button
          onClick={() => setCollapsed(true)}
          title="Collapse Inspector"
          className="rounded-lg p-1 text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 space-y-4 text-xs">
        {wall && (
          <div className="space-y-3">
            <div>
              <label className="text-[#94A3B8] block mb-1">Wall Role</label>
              <select
                value={wall.wall_type}
                onChange={(e) => updateWall(wall.id, { wall_type: e.target.value as 'exterior' | 'interior' })}
                className="w-full rounded-lg border border-[#1F2942] bg-[#070A14] px-2.5 py-1.5 text-white"
              >
                <option value="exterior">Exterior Wall</option>
                <option value="interior">Interior Partition</option>
              </select>
            </div>
            <div>
              <label className="text-[#94A3B8] block mb-1">Thickness ({wall.thickness.toFixed(2)}m)</label>
              <input
                type="range"
                min={0.1}
                max={0.4}
                step={0.02}
                value={wall.thickness}
                onChange={(e) => updateWall(wall.id, { thickness: parseFloat(e.target.value) })}
                className="w-full accent-[#00F0FF]"
              />
            </div>
            <div>
              <label className="text-[#94A3B8] block mb-1">Height ({wall.height.toFixed(2)}m)</label>
              <input
                type="range"
                min={2.2}
                max={4.2}
                step={0.1}
                value={wall.height}
                onChange={(e) => updateWall(wall.id, { height: parseFloat(e.target.value) })}
                className="w-full accent-[#00F0FF]"
              />
            </div>
            {wall.wall_type === 'exterior' && (
              <div>
                <label className="text-[#94A3B8] block mb-1">Facade Finish</label>
                <select
                  value={wall.material_ext || 'stucco_white'}
                  onChange={(e) => updateWall(wall.id, { material_ext: e.target.value })}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#070A14] px-2.5 py-1.5 text-white"
                >
                  <option value="stucco_white">White Stucco Plaster</option>
                  <option value="brick_warm">Warm Brick Masonry</option>
                  <option value="timber_cladding">Timber Cladding</option>
                </select>
              </div>
            )}
          </div>
        )}

        {door && (
          <div className="space-y-3">
            <div>
              <label className="text-[#94A3B8] block mb-1">Door Width ({door.width.toFixed(2)}m)</label>
              <input
                type="range"
                min={0.7}
                max={1.8}
                step={0.05}
                value={door.width}
                onChange={(e) => updateDoor(door.id, { width: parseFloat(e.target.value) })}
                className="w-full accent-[#00F0FF]"
              />
            </div>
            <div>
              <label className="text-[#94A3B8] block mb-1">Swing Direction</label>
              <div className="grid grid-cols-2 gap-2">
                {(['left', 'right'] as const).map((dir) => (
                  <button
                    key={dir}
                    onClick={() => updateDoor(door.id, { swing_direction: dir })}
                    className={`rounded-lg border py-1.5 capitalize ${
                      door.swing_direction === dir
                        ? 'border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF]'
                        : 'border-[#1F2942] text-[#94A3B8]'
                    }`}
                  >
                    {dir}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {win && (
          <div className="space-y-3">
            <div>
              <label className="text-[#94A3B8] block mb-1">Window Width ({win.width.toFixed(2)}m)</label>
              <input
                type="range"
                min={0.6}
                max={2.6}
                step={0.1}
                value={win.width}
                onChange={(e) => updateWindow(win.id, { width: parseFloat(e.target.value) })}
                className="w-full accent-[#00F0FF]"
              />
            </div>
            <div>
              <label className="text-[#94A3B8] block mb-1">Sill Height ({win.sill_height.toFixed(2)}m)</label>
              <input
                type="range"
                min={0.2}
                max={1.4}
                step={0.05}
                value={win.sill_height}
                onChange={(e) => updateWindow(win.id, { sill_height: parseFloat(e.target.value) })}
                className="w-full accent-[#00F0FF]"
              />
            </div>
          </div>
        )}

        {room && (
          <div className="space-y-3">
            <div>
              <label className="text-[#94A3B8] block mb-1">Room Name</label>
              <input
                type="text"
                value={room.name}
                onChange={(e) => updateRoom(room.id, { name: e.target.value })}
                className="w-full rounded-lg border border-[#1F2942] bg-[#070A14] px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="text-[#94A3B8] block mb-1">Room Type</label>
              <select
                value={room.room_type}
                onChange={(e) => updateRoom(room.id, { room_type: e.target.value })}
                className="w-full rounded-lg border border-[#1F2942] bg-[#070A14] px-2.5 py-1.5 text-white"
              >
                <option value="living">Living Room</option>
                <option value="bedroom">Bedroom</option>
                <option value="kitchen">Kitchen &amp; Dining</option>
                <option value="bathroom">Bathroom</option>
                <option value="office">Home Office</option>
              </select>
            </div>
            <div>
              <label className="text-[#94A3B8] block mb-1">Floor Finish</label>
              <select
                value={room.floor_material}
                onChange={(e) => updateRoom(room.id, { floor_material: e.target.value })}
                className="w-full rounded-lg border border-[#1F2942] bg-[#070A14] px-2.5 py-1.5 text-white"
              >
                <option value="hardwood_oak">Oak Hardwood</option>
                <option value="parquet_herringbone">Herringbone Parquet</option>
                <option value="tile_marble">Carrara Marble</option>
                <option value="tile_slate">Matte Slate Tile</option>
                <option value="concrete_polished">Polished Concrete</option>
                <option value="carpet_plush">Plush Carpet</option>
              </select>
            </div>
            <div className="rounded-lg border border-[#1F2942] bg-[#070A14] p-2.5 font-mono text-[11px] text-[#94A3B8]">
              Area: <strong className="text-[#00F0FF]">{room.area_sqm.toFixed(1)} m²</strong> ({room.area_sqft.toFixed(0)} ft²)
            </div>
            <button
              onClick={() => navigateToRoom(room.id)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#00F0FF]/40 bg-[#00F0FF]/15 py-2 font-semibold text-[#00F0FF] hover:bg-[#00F0FF]/25"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>Walk / Navigate Here</span>
            </button>
            <button
              onClick={() => autoFurnishRoom(room.id)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#10B981] py-2 font-bold text-[#070A14] hover:bg-[#34D399]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Auto-Furnish Room</span>
            </button>
            <button
              onClick={onOpenFurniture}
              className="w-full rounded-lg border border-[#1F2942] bg-[#161F33] py-2 font-semibold text-[#F1F5F9] hover:border-[#00F0FF]"
            >
              + Place Custom Furniture
            </button>
          </div>
        )}

        {furn && (
          <div className="space-y-3">
            <div className="font-semibold text-white">{furn.name}</div>
            <div>
              <label className="text-[#94A3B8] block mb-1">
                Rotation ({Math.round((furn.rotation_y * 180) / Math.PI)}°)
              </label>
              <input
                type="range"
                min={0}
                max={Math.PI * 2}
                step={Math.PI / 8}
                value={furn.rotation_y}
                onChange={(e) => updateFurniture(furn.id, { rotation_y: parseFloat(e.target.value) })}
                className="w-full accent-[#00F0FF]"
              />
            </div>
          </div>
        )}

        {selectedEntity.type && (
          <button
            onClick={deleteSelected}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 py-2 font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Selected</span>
          </button>
        )}

        {!selectedEntity.type && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#00F0FF] font-semibold">
              <Home className="h-4 w-4" />
              <span>Roof Architecture</span>
            </div>
            <div>
              <label className="text-[#94A3B8] block mb-1">Roof Style</label>
              <select
                value={model.building.roof.roof_type}
                onChange={(e) => updateRoof({ roof_type: e.target.value as RoofType, visible: true })}
                className="w-full rounded-lg border border-[#1F2942] bg-[#070A14] px-2.5 py-1.5 text-white"
              >
                <option value="gable">Gable Pitched Roof</option>
                <option value="hip">Hip Roof</option>
                <option value="shed">Modern Shed Roof</option>
                <option value="flat">Flat Parapet Roof</option>
              </select>
            </div>
            <div>
              <label className="text-[#94A3B8] block mb-1">Pitch ({model.building.roof.pitch}°)</label>
              <input
                type="range"
                min={8}
                max={40}
                step={2}
                value={model.building.roof.pitch}
                onChange={(e) => updateRoof({ pitch: parseFloat(e.target.value) })}
                className="w-full accent-[#00F0FF]"
              />
            </div>
            <div>
              <label className="text-[#94A3B8] block mb-1">Roof Material</label>
              <select
                value={model.building.roof.material}
                onChange={(e) => updateRoof({ material: e.target.value, visible: true })}
                className="w-full rounded-lg border border-[#1F2942] bg-[#070A14] px-2.5 py-1.5 text-white"
              >
                <option value="slate_shingle">Architectural Slate</option>
                <option value="terracotta">Terracotta Tile</option>
                <option value="zinc_standing_seam">Standing Seam Zinc</option>
                <option value="timber_shingle">Cedar Shingle</option>
              </select>
            </div>

            <div className="border-t border-[#1F2942] pt-3 space-y-2">
              <label className="flex items-center justify-between text-[#CBD5E1] cursor-pointer">
                <span>Home Robo Auto-Explore</span>
                <input
                  type="checkbox"
                  checked={companionAutoExplore}
                  onChange={toggleCompanionAutoExplore}
                  className="accent-[#00F0FF]"
                />
              </label>
            </div>

            <button
              onClick={onOpenFurniture}
              className="w-full rounded-lg border border-[#1F2942] bg-[#161F33] py-2 font-semibold text-[#F1F5F9] hover:border-[#00F0FF]"
            >
              + Place Furniture in Room
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
