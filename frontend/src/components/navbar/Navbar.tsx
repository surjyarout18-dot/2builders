import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Armchair,
  Box,
  Boxes,
  Building2,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Home,
  Menu,
  Split,
  Square,
  Star,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { ViewMode } from '../../types/architectural';

interface NavbarProps {
  onOpenUpload: () => void;
  onOpenHousePlans: () => void;
  onOpenFurniture: () => void;
  onOpenSchedule: () => void;
  onOpenExport: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenUpload,
  onOpenHousePlans,
  onOpenFurniture,
  onOpenSchedule,
  onOpenExport,
}) => {
  const { viewMode, setViewMode, model, unitSystem, toggleUnitSystem, navigateToPath } =
    useFloorPlanStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedSession, setCopiedSession] = useState(false);

  const handleCopySessionUrl = () => {
    const shareUrl = `${window.location.origin}/studio/${encodeURIComponent(model.project_id)}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedSession(true);
    setTimeout(() => setCopiedSession(false), 1800);
  };

  const modes: { id: ViewMode; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    { id: '2d', label: '2D Plan', shortLabel: '2D', icon: <Square className="h-3.5 w-3.5" /> },
    { id: 'split', label: 'Split 2D/3D', shortLabel: 'Split', icon: <Split className="h-3.5 w-3.5" /> },
    { id: '3d', label: '3D House', shortLabel: '3D', icon: <Box className="h-3.5 w-3.5" /> },
    { id: 'walkthrough', label: 'Walk', shortLabel: 'Walk', icon: <User className="h-3.5 w-3.5" /> },
  ];

  return (
    <header className="relative flex h-13 sm:h-14 w-full shrink-0 items-center justify-between border-b border-[#1F2942] bg-[#0A0D14] px-2.5 sm:px-4 select-none z-30">
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigateToPath('/')}
          className="flex items-center gap-2 text-left hover:opacity-90"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00F0FF]/15 text-[#00F0FF] ring-1 ring-[#00F0FF]/35">
            <Boxes className="h-4 w-4" />
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-extrabold tracking-tight text-white">
              2<span className="text-[#00F0FF]">builders</span>
            </div>
            <div className="font-mono text-[10px] text-[#94A3B8] max-w-[140px] truncate">
              {model.name}
            </div>
          </div>
        </button>

        <button
          onClick={() => navigateToPath('/')}
          title="Back to Home (/)"
          className="hidden lg:flex items-center gap-1 rounded-lg border border-[#1F2942] bg-[#111726] px-2 py-1 text-[11px] font-semibold text-[#94A3B8] hover:border-[#00F0FF] hover:text-[#00F0FF]"
        >
          <Home className="h-3 w-3" />
          <span>Home</span>
        </button>

        <button
          onClick={() => navigateToPath('/designs')}
          title="Browse Designs & Featured (/designs)"
          className="hidden lg:flex items-center gap-1 rounded-lg border border-[#1F2942] bg-[#111726] px-2 py-1 text-[11px] font-semibold text-[#CBD5E1] hover:border-[#00F0FF] hover:text-[#00F0FF]"
        >
          <Star className="h-3 w-3 text-[#FBBF24]" />
          <span>Designs</span>
        </button>

        <button
          onClick={handleCopySessionUrl}
          title={`Design Session ID: ${model.project_id} — Click to copy /studio/${model.project_id}`}
          className="hidden xl:flex items-center gap-1 rounded-lg border border-[#00F0FF]/30 bg-[#00F0FF]/10 px-2 py-1 font-mono text-[10px] font-semibold text-[#00F0FF] hover:bg-[#00F0FF]/20"
        >
          {copiedSession ? <Check className="h-3 w-3 text-[#10B981]" /> : <Copy className="h-3 w-3" />}
          <span className="max-w-[110px] truncate">#{model.project_id}</span>
        </button>

        <button
          onClick={toggleUnitSystem}
          title="Switch Feet (ft) / Meters (m)"
          className="flex items-center gap-1 rounded-lg border border-[#1F2942] bg-[#111726] px-2 py-1 font-mono text-[11px] font-bold"
        >
          <span className={unitSystem === 'imperial' ? 'text-[#00F0FF]' : 'text-[#64748B]'}>ft</span>
          <span className="text-[#475569]">/</span>
          <span className={unitSystem === 'metric' ? 'text-[#00F0FF]' : 'text-[#64748B]'}>m</span>
        </button>
      </div>

      {/* View Switcher */}
      <div className="flex items-center rounded-xl border border-[#1F2942] bg-[#111726] p-0.5 sm:p-1">
        {modes.map((m) => (
          <button
            key={m.id}
            onClick={() => setViewMode(m.id)}
            className={`flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold transition-all ${
              viewMode === m.id
                ? 'bg-[#00F0FF] text-[#070A14] font-bold shadow'
                : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            {m.icon}
            <span className="hidden md:inline">{m.label}</span>
            <span className="md:hidden">{m.shortLabel}</span>
          </button>
        ))}
      </div>

      {/* Desktop Actions */}
      <div className="hidden lg:flex items-center gap-1.5">
        <button
          onClick={onOpenHousePlans}
          className="flex items-center gap-1.5 rounded-lg border border-[#00F0FF]/40 bg-[#00F0FF]/15 px-2.5 py-1.5 text-xs font-bold text-[#00F0FF] hover:bg-[#00F0FF]/25"
        >
          <Building2 className="h-3.5 w-3.5" />
          <span>3/4/5BHK &amp; Villas</span>
        </button>

        <button
          onClick={onOpenUpload}
          className="flex items-center gap-1.5 rounded-lg border border-[#1F2942] bg-[#111726] px-2.5 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF]"
        >
          <UploadCloud className="h-3.5 w-3.5 text-[#00F0FF]" />
          <span>Upload 2D</span>
        </button>

        <button
          onClick={onOpenFurniture}
          className="flex items-center gap-1.5 rounded-lg border border-[#1F2942] bg-[#111726] px-2.5 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF]"
        >
          <Armchair className="h-3.5 w-3.5" />
          <span>Furniture</span>
        </button>

        <button
          onClick={onOpenSchedule}
          className="flex items-center gap-1.5 rounded-lg border border-[#1F2942] bg-[#111726] px-2.5 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF]"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>Schedule</span>
        </button>

        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-[#070A14] hover:bg-[#34D399]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export</span>
        </button>
      </div>

      {/* Mobile Compact Action Button + Drawer */}
      <div className="flex lg:hidden items-center gap-1.5">
        <button
          onClick={onOpenFurniture}
          title="Place Furniture"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1F2942] bg-[#111726] text-[#CBD5E1]"
        >
          <Armchair className="h-4 w-4" />
        </button>
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Open menu"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1F2942] bg-[#111726] text-[#00F0FF]"
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ type: 'spring', damping: 24, stiffness: 340 }}
            className="absolute right-2 top-14 z-50 w-56 rounded-2xl border border-[#1F2942] bg-[#0B101D]/98 p-2 shadow-2xl backdrop-blur-xl lg:hidden space-y-1"
          >
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenHousePlans(); }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#00F0FF] hover:bg-[#161F33]"
            >
              <Building2 className="h-4 w-4" /> 3/4/5BHK &amp; Villas
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenUpload(); }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white hover:bg-[#161F33]"
            >
              <UploadCloud className="h-4 w-4 text-[#00F0FF]" /> Upload 2D Floor Plan
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenFurniture(); }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white hover:bg-[#161F33]"
            >
              <Armchair className="h-4 w-4" /> Place Furniture
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenSchedule(); }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white hover:bg-[#161F33]"
            >
              <FileSpreadsheet className="h-4 w-4" /> Schedule &amp; Areas
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenExport(); }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#10B981] hover:bg-[#161F33]"
            >
              <Download className="h-4 w-4" /> Export (GLB / OBJ / PDF)
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); navigateToPath('/designs'); }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#FBBF24] hover:bg-[#161F33]"
            >
              <Star className="h-4 w-4" /> Designs &amp; Featured
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); navigateToPath('/'); }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#94A3B8] hover:bg-[#161F33]"
            >
              <Home className="h-4 w-4" /> Back to Home
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
