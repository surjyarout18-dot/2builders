import React from 'react';
import {
  BoxSelect,
  Columns3,
  DoorOpen,
  Eye,
  EyeOff,
  Magnet,
  Maximize,
  Maximize2,
  Milestone,
  MousePointer,
  Redo2,
  Ruler,
  Scale,
  ShieldCheck,
  Square,
  Undo2,
} from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { CADTool } from '../../types/architectural';

interface Toolbar2DProps {
  onOpenCalibration: () => void;
  onResetView: () => void;
  snapToGrid: boolean;
  onToggleSnap: () => void;
}

export const Toolbar2D: React.FC<Toolbar2DProps> = ({
  onOpenCalibration,
  onResetView,
  snapToGrid,
  onToggleSnap,
}) => {
  const {
    activeTool,
    setActiveTool,
    undo,
    redo,
    historyIndex,
    history,
    underlayImage,
    showUnderlay,
    toggleShowUnderlay,
    solveAllOverlaps,
  } = useFloorPlanStore();

  const tools: { id: CADTool; label: string; icon: React.ReactNode }[] = [
    { id: 'select', label: 'Select (V)', icon: <MousePointer className="h-4 w-4" /> },
    { id: 'wall', label: 'Draw Wall (W)', icon: <Square className="h-4 w-4" /> },
    { id: 'rect_room', label: 'Box Room (R)', icon: <BoxSelect className="h-4 w-4" /> },
    { id: 'door', label: 'Add Door (D)', icon: <DoorOpen className="h-4 w-4" /> },
    { id: 'window', label: 'Add Window (N)', icon: <Maximize2 className="h-4 w-4" /> },
    { id: 'stair', label: 'Add Stair (S)', icon: <Milestone className="h-4 w-4" /> },
    { id: 'column', label: 'Add Column (C)', icon: <Columns3 className="h-4 w-4" /> },
    { id: 'measure', label: 'Measure (M)', icon: <Ruler className="h-4 w-4" /> },
  ];

  return (
    <div className="absolute left-2 sm:left-3 top-2 sm:top-3 z-20 flex max-w-[calc(100%-16px)] items-center gap-1 overflow-x-auto scrollbar-none rounded-xl border border-[#1F2942] bg-[#0B101D]/92 p-1 sm:p-1.5 shadow-xl backdrop-blur-md">
      {tools.map((t) => (
        <button
          key={t.id}
          onClick={() => setActiveTool(t.id)}
          title={t.label}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${
            activeTool === t.id
              ? 'bg-[#00F0FF] text-[#070A14] font-bold shadow-md shadow-[#00F0FF]/20'
              : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
          }`}
        >
          {t.icon}
        </button>
      ))}

      <div className="mx-0.5 h-5 w-[1px] shrink-0 bg-[#1F2942]" />

      <button
        onClick={onToggleSnap}
        title={snapToGrid ? 'Grid Snap ON' : 'Grid Snap OFF'}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${
          snapToGrid ? 'bg-[#00F0FF]/15 text-[#00F0FF]' : 'text-[#94A3B8] hover:bg-[#1F2942]'
        }`}
      >
        <Magnet className="h-4 w-4" />
      </button>

      <button
        onClick={onOpenCalibration}
        title="Calibrate Scale"
        className="flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#00F0FF] hover:bg-[#00F0FF]/10"
      >
        <Scale className="h-3.5 w-3.5" />
        <span className="hidden md:inline">Scale</span>
      </button>

      {underlayImage && (
        <button
          onClick={toggleShowUnderlay}
          title={showUnderlay ? 'Hide Underlay Plan' : 'Show Underlay Plan'}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
        >
          {showUnderlay ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>
      )}

      <button
        onClick={() => solveAllOverlaps()}
        title="Enforce Zero-Overlap"
        className="flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#10B981] hover:bg-[#10B981]/10"
      >
        <ShieldCheck className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">No-Overlap</span>
      </button>

      <div className="mx-0.5 h-5 w-[1px] shrink-0 bg-[#1F2942]" />

      <button
        onClick={undo}
        disabled={historyIndex <= 0}
        title="Undo"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#1F2942] disabled:opacity-30"
      >
        <Undo2 className="h-4 w-4" />
      </button>
      <button
        onClick={redo}
        disabled={historyIndex >= history.length - 1}
        title="Redo"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#1F2942] disabled:opacity-30"
      >
        <Redo2 className="h-4 w-4" />
      </button>
      <button
        onClick={onResetView}
        title="Center View"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
      >
        <Maximize className="h-4 w-4" />
      </button>
    </div>
  );
};
