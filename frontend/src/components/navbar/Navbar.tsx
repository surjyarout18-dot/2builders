import React from 'react';
import {
  Armchair,
  Box,
  Boxes,
  Download,
  FileSpreadsheet,
  Home,
  Split,
  Square,
  UploadCloud,
  User,
  Wand2,
} from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { ViewMode } from '../../types/architectural';

interface NavbarProps {
  onOpenUpload: () => void;
  onOpenPromptStudio: () => void;
  onOpenFurniture: () => void;
  onOpenSchedule: () => void;
  onOpenExport: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenUpload,
  onOpenPromptStudio,
  onOpenFurniture,
  onOpenSchedule,
  onOpenExport,
}) => {
  const { viewMode, setViewMode, model, unitSystem, toggleUnitSystem, setCurrentPage } =
    useFloorPlanStore();

  const modes: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
    { id: '2d', label: '2D Plan', icon: <Square className="h-3.5 w-3.5" /> },
    { id: 'split', label: 'Split 2D/3D', icon: <Split className="h-3.5 w-3.5" /> },
    { id: '3d', label: '3D House', icon: <Box className="h-3.5 w-3.5" /> },
    { id: 'walkthrough', label: 'Walk', icon: <User className="h-3.5 w-3.5" /> },
  ];

  return (
    <header className="flex h-14 w-full shrink-0 items-center justify-between border-b border-[#1F2942] bg-[#0A0D14] px-4 select-none z-30">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setCurrentPage('landing')}
          className="flex items-center gap-2 text-left hover:opacity-90"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00F0FF]/15 text-[#00F0FF] ring-1 ring-[#00F0FF]/35">
            <Boxes className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-tight text-white">
              2<span className="text-[#00F0FF]">builders</span>
            </div>
            <div className="font-mono text-[10px] text-[#94A3B8] max-w-[160px] truncate">
              {model.name}
            </div>
          </div>
        </button>

        <button
          onClick={() => setCurrentPage('landing')}
          title="Back to Home"
          className="hidden lg:flex items-center gap-1 rounded-lg border border-[#1F2942] bg-[#111726] px-2.5 py-1 text-[11px] font-semibold text-[#94A3B8] hover:border-[#00F0FF] hover:text-[#00F0FF]"
        >
          <Home className="h-3 w-3" />
          <span>Home</span>
        </button>

        <button
          onClick={toggleUnitSystem}
          title="Switch Metric / Imperial"
          className="hidden md:flex items-center gap-1 rounded-lg border border-[#1F2942] bg-[#111726] px-2 py-1 font-mono text-[11px] font-bold"
        >
          <span className={unitSystem === 'metric' ? 'text-[#00F0FF]' : 'text-[#64748B]'}>m</span>
          <span className="text-[#475569]">/</span>
          <span className={unitSystem === 'imperial' ? 'text-[#00F0FF]' : 'text-[#64748B]'}>ft</span>
        </button>
      </div>

      <div className="flex items-center rounded-xl border border-[#1F2942] bg-[#111726] p-1">
        {modes.map((m) => (
          <button
            key={m.id}
            onClick={() => setViewMode(m.id)}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
              viewMode === m.id
                ? 'bg-[#00F0FF] text-[#070A14] font-bold shadow'
                : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            {m.icon}
            <span className="hidden sm:inline">{m.label}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenPromptStudio}
          className="flex items-center gap-1.5 rounded-lg border border-[#00F0FF]/40 bg-[#00F0FF]/15 px-2.5 py-1.5 text-xs font-bold text-[#00F0FF] hover:bg-[#00F0FF]/25"
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Prompt Studio</span>
        </button>

        <button
          onClick={onOpenUpload}
          className="flex items-center gap-1.5 rounded-lg border border-[#1F2942] bg-[#111726] px-2.5 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF]"
        >
          <UploadCloud className="h-3.5 w-3.5 text-[#00F0FF]" />
          <span className="hidden md:inline">Upload 2D</span>
        </button>

        <button
          onClick={onOpenFurniture}
          className="flex items-center gap-1.5 rounded-lg border border-[#1F2942] bg-[#111726] px-2.5 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF]"
        >
          <Armchair className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Furniture</span>
        </button>

        <button
          onClick={onOpenSchedule}
          className="flex items-center gap-1.5 rounded-lg border border-[#1F2942] bg-[#111726] px-2.5 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF]"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Schedule</span>
        </button>

        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-[#070A14] hover:bg-[#34D399]"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>
      </div>
    </header>
  );
};
