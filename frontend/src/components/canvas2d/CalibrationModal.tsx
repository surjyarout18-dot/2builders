import React, { useState } from 'react';
import { Scale, X } from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

interface CalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  measuredMeters: number;
}

export const CalibrationModal: React.FC<CalibrationModalProps> = ({
  isOpen,
  onClose,
  measuredMeters,
}) => {
  const { applyScaleCalibration, unitSystem } = useFloorPlanStore();
  const [currentSpan, setCurrentSpan] = useState<string>(measuredMeters > 0 ? measuredMeters.toFixed(2) : '4.00');
  const [targetSpan, setTargetSpan] = useState<string>('4.00');

  if (!isOpen) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const cur = parseFloat(currentSpan);
    const tgt = parseFloat(targetSpan);
    if (!Number.isFinite(cur) || !Number.isFinite(tgt) || cur <= 0 || tgt <= 0) return;
    const realMeters = unitSystem === 'imperial' ? tgt * 0.3048 : tgt;
    const curMeters = unitSystem === 'imperial' ? cur * 0.3048 : cur;
    applyScaleCalibration(curMeters, realMeters);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#1F2942] bg-[#111726] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-[#00F0FF]">
            <Scale className="h-5 w-5" />
            <h3 className="text-base font-bold text-[#F1F5F9]">Calibrate Floor Plan Scale</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-[#94A3B8] hover:bg-[#1F2942]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-[#94A3B8] mb-4">
          Use the Measure tool (`M`) on a known wall or doorway first, then enter its current measured length and real-world length to rescale the entire 2D &amp; 3D house.
        </p>
        <form onSubmit={handleApply} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#CBD5E1] block mb-1">
              Current Plan Length ({unitSystem === 'imperial' ? 'ft' : 'm'})
            </label>
            <input
              type="number"
              step="0.01"
              value={currentSpan}
              onChange={(e) => setCurrentSpan(e.target.value)}
              className="w-full rounded-lg border border-[#1F2942] bg-[#0A0D14] px-3 py-2 text-sm font-mono text-white focus:border-[#00F0FF] outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#CBD5E1] block mb-1">
              Real-World Dimension ({unitSystem === 'imperial' ? 'ft' : 'm'})
            </label>
            <input
              type="number"
              step="0.01"
              value={targetSpan}
              onChange={(e) => setTargetSpan(e.target.value)}
              className="w-full rounded-lg border border-[#1F2942] bg-[#0A0D14] px-3 py-2 text-sm font-mono text-white focus:border-[#00F0FF] outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#1F2942] px-4 py-2 text-xs font-semibold text-[#94A3B8] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#00F0FF] px-4 py-2 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF]"
            >
              Apply Scale
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
