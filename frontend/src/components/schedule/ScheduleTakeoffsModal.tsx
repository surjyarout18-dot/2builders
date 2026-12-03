import React, { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, ShieldCheck, X } from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { wallLength } from '../../utils/geometrySolver';

export const ScheduleTakeoffsModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { model, unitSystem, solveAllOverlaps } = useFloorPlanStore();
  const [auditMsg, setAuditMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const totalAreaSqm = model.floors.reduce(
    (s, f) => s + f.rooms.reduce((rs, r) => rs + r.area_sqm, 0),
    0
  );
  const totalWallLen = model.floors.reduce(
    (s, f) => s + f.walls.reduce((ws, w) => ws + wallLength(w), 0),
    0
  );
  const totalDoors = model.floors.reduce((s, f) => s + f.doors.length, 0);
  const totalWindows = model.floors.reduce((s, f) => s + f.windows.length, 0);

  const handleAudit = () => {
    const res = solveAllOverlaps();
    setAuditMsg(
      `Zero-Overlap Audit complete: ${res.mergedWalls} walls merged, ${res.splitCrossings} crossings split, ${res.adjustedOpenings} openings aligned.`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl border border-[#1F2942] bg-[#111726] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1F2942] bg-[#0A0D14] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-[#00F0FF]" />
            <h2 className="text-base font-bold text-[#F1F5F9]">Property Schedule &amp; Quantity Takeoffs</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#1F2942]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#1F2942] bg-[#0A0D14] p-3">
              <div className="text-[11px] text-[#94A3B8]">Total Floor Area</div>
              <div className="mt-1 font-mono text-lg font-bold text-[#00F0FF]">
                {unitSystem === 'imperial'
                  ? `${(totalAreaSqm * 10.7639).toFixed(0)} ft²`
                  : `${totalAreaSqm.toFixed(1)} m²`}
              </div>
            </div>
            <div className="rounded-xl border border-[#1F2942] bg-[#0A0D14] p-3">
              <div className="text-[11px] text-[#94A3B8]">Wall Length</div>
              <div className="mt-1 font-mono text-lg font-bold text-white">{totalWallLen.toFixed(1)} m</div>
            </div>
            <div className="rounded-xl border border-[#1F2942] bg-[#0A0D14] p-3">
              <div className="text-[11px] text-[#94A3B8]">Doors</div>
              <div className="mt-1 font-mono text-lg font-bold text-[#10B981]">{totalDoors}</div>
            </div>
            <div className="rounded-xl border border-[#1F2942] bg-[#0A0D14] p-3">
              <div className="text-[11px] text-[#94A3B8]">Windows</div>
              <div className="mt-1 font-mono text-lg font-bold text-[#38BDF8]">{totalWindows}</div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-[#A7F3D0]">
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              <span>{auditMsg || 'Enforce non-overlapping walls, doors, windows, and room slabs across all floors.'}</span>
            </div>
            <button
              onClick={handleAudit}
              className="shrink-0 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-[#070A14] hover:bg-[#34D399]"
            >
              Run Audit
            </button>
          </div>

          {model.floors.map((fl) => (
            <div key={fl.id} className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                {fl.name} ({fl.rooms.length} Rooms)
              </h3>
              <div className="overflow-hidden rounded-xl border border-[#1F2942]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0A0D14] text-[#94A3B8]">
                    <tr>
                      <th className="px-3 py-2">Room</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Finish</th>
                      <th className="px-3 py-2 text-right">Area</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F2942] bg-[#0D1322]">
                    {fl.rooms.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-semibold text-white">{r.name}</td>
                        <td className="px-3 py-2 capitalize text-[#94A3B8]">{r.room_type}</td>
                        <td className="px-3 py-2 text-[#CBD5E1]">{r.floor_material.replace('_', ' ')}</td>
                        <td className="px-3 py-2 text-right font-mono text-[#00F0FF]">
                          {unitSystem === 'imperial' ? `${r.area_sqft.toFixed(0)} ft²` : `${r.area_sqm.toFixed(1)} m²`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
