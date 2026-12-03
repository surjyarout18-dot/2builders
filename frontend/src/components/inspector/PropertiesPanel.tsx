import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Home, Lightbulb, Navigation, SlidersHorizontal, Sparkles, Trash2, X } from 'lucide-react';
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
    toggleRoomLight,
    setAllRoomLights,
    companionAutoExplore,
    toggleCompanionAutoExplore,
    unitSystem,
  } = useFloorPlanStore();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const floor = model.floors[activeFloorIndex] || model.floors[0];
  if (!floor) return null;

  const wall = selectedEntity.type === 'wall' ? floor.walls.find((w) => w.id === selectedEntity.id) : null;
  const door = selectedEntity.type === 'door' ? floor.doors.find((d) => d.id === selectedEntity.id) : null;
  const win = selectedEntity.type === 'window' ? floor.windows.find((w) => w.id === selectedEntity.id) : null;
  const room = selectedEntity.type === 'room' ? floor.rooms.find((r) => r.id === selectedEntity.id) : null;
  const furn = selectedEntity.type === 'furniture' ? floor.furniture.find((f) => f.id === selectedEntity.id) : null;

  const fmtLen = (m: number) =>
    unitSystem === 'imperial' ? `${(m * 3.28084).toFixed(2)} ft` : `${m.toFixed(2)} m`;

  const panelBody = (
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
            <label className="text-[#94A3B8] block mb-1">Thickness ({fmtLen(wall.thickness)})</label>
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
            <label className="text-[#94A3B8] block mb-1">Height ({fmtLen(wall.height)})</label>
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
            <label className="text-[#94A3B8] block mb-1">Door Width ({fmtLen(door.width)})</label>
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
            <label className="text-[#94A3B8] block mb-1">Window Width ({fmtLen(win.width)})</label>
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
            <label className="text-[#94A3B8] block mb-1">Sill Height ({fmtLen(win.sill_height)})</label>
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

          <button
            onClick={() => toggleRoomLight(room.id)}
            className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 font-semibold transition-all ${
              room.light_on !== false
                ? 'border-[#F59E0B]/50 bg-[#F59E0B]/20 text-[#FDE047]'
                : 'border-[#1F2942] bg-[#070A14] text-[#94A3B8]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4" />
              Room Light
            </span>
            <span className="font-mono">{room.light_on !== false ? 'ON' : 'OFF'}</span>
          </button>

          <div className="rounded-lg border border-[#1F2942] bg-[#070A14] p-2.5 font-mono text-[11px] text-[#94A3B8]">
            Area:{' '}
            <strong className="text-[#00F0FF]">
              {unitSystem === 'imperial' ? `${room.area_sqft.toFixed(0)} sq ft` : `${room.area_sqm.toFixed(1)} m²`}
            </strong>
          </div>
          <button
            onClick={() => navigateToRoom(room.id)}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#00F0FF]/40 bg-[#00F0FF]/15 py-2 font-semibold text-[#00F0FF]"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>Walk / Navigate Here</span>
          </button>
          <button
            onClick={() => autoFurnishRoom(room.id)}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#10B981] py-2 font-bold text-[#070A14]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Auto-Furnish Room</span>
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
            <span>Flat Roof &amp; Room Lighting</span>
          </div>
          <div>
            <label className="text-[#94A3B8] block mb-1">Roof Style</label>
            <select
              value={model.building.roof.roof_type}
              onChange={(e) => updateRoof({ roof_type: e.target.value as RoofType, visible: true })}
              className="w-full rounded-lg border border-[#1F2942] bg-[#070A14] px-2.5 py-1.5 text-white"
            >
              <option value="flat">Flat Parapet Roof (Default)</option>
              <option value="gable">Gable Pitched Roof</option>
              <option value="hip">Hip Roof</option>
              <option value="shed">Modern Shed Roof</option>
            </select>
          </div>

          <div className="border-t border-[#1F2942] pt-3 space-y-2">
            <div className="flex items-center justify-between text-[#CBD5E1] font-semibold">
              <span>Room Lights</span>
              <div className="flex gap-1">
                <button
                  onClick={() => setAllRoomLights(true)}
                  className="rounded bg-[#F59E0B]/20 px-2 py-0.5 text-[10px] text-[#FDE047]"
                >
                  All ON
                </button>
                <button
                  onClick={() => setAllRoomLights(false)}
                  className="rounded bg-[#1E293B] px-2 py-0.5 text-[10px] text-[#94A3B8]"
                >
                  All OFF
                </button>
              </div>
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1">
              {floor.rooms.map((r) => {
                const on = r.light_on !== false;
                return (
                  <button
                    key={r.id}
                    onClick={() => toggleRoomLight(r.id)}
                    className="flex w-full items-center justify-between rounded-lg border border-[#1F2942] bg-[#070A14] px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="truncate text-[#E2E8F0]">{r.name}</span>
                    <span className={`font-mono font-bold ${on ? 'text-[#FDE047]' : 'text-[#64748B]'}`}>
                      {on ? 'ON' : 'OFF'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between text-[#CBD5E1] cursor-pointer pt-1">
            <span>Home Robo Auto-Explore</span>
            <input
              type="checkbox"
              checked={companionAutoExplore}
              onChange={toggleCompanionAutoExplore}
              className="accent-[#00F0FF]"
            />
          </label>

          <button
            onClick={onOpenFurniture}
            className="w-full rounded-lg border border-[#1F2942] bg-[#161F33] py-2 font-semibold text-[#F1F5F9] hover:border-[#00F0FF]"
          >
            + Place Furniture in Room
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Inspector Rail */}
      <div className="hidden md:flex">
        {collapsed ? (
          <div className="flex flex-col items-center border-l border-[#1F2942] bg-[#0B101D] p-2">
            <button
              onClick={() => setCollapsed(false)}
              title="Expand Inspector"
              className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <aside className="w-72 shrink-0 border-l border-[#1F2942] bg-[#0B101D] flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#1F2942] px-4 py-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                {selectedEntity.type ? `${selectedEntity.type} Inspector` : 'House & Lights'}
              </span>
              <button
                onClick={() => setCollapsed(true)}
                title="Collapse Inspector"
                className="rounded-lg p-1 text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            {panelBody}
          </aside>
        )}
      </div>

      {/* Mobile Floating Inspector Button & Bottom Sheet */}
      <div className="md:hidden">
        <button
          onClick={() => setMobileDrawerOpen(true)}
          className="fixed bottom-3 right-3 z-30 flex items-center gap-1.5 rounded-full border border-[#00F0FF]/50 bg-[#0B101D]/95 px-3.5 py-2 text-xs font-bold text-[#00F0FF] shadow-2xl backdrop-blur-xl"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Controls</span>
        </button>

        <AnimatePresence>
          {mobileDrawerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 z-50 flex flex-col justify-end bg-black/65 backdrop-blur-sm"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[72vh] w-full rounded-t-2xl border-t border-[#1F2942] bg-[#0B101D] overflow-y-auto"
              >
                <div className="sticky top-0 flex items-center justify-between border-b border-[#1F2942] bg-[#0A0D14] px-4 py-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#00F0FF]">
                    {selectedEntity.type ? `${selectedEntity.type} Inspector` : 'House, Roof & Room Lights'}
                  </span>
                  <button onClick={() => setMobileDrawerOpen(false)} className="rounded-lg p-1 text-[#94A3B8]">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {panelBody}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};
