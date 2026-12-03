import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bath,
  BedDouble,
  Boxes,
  Check,
  Compass,
  Copy,
  Eye,
  Home,
  Layers,
  Maximize2,
  Sparkles,
  Star,
  UploadCloud,
} from 'lucide-react';
import { HOUSE_PRESETS, createSampleHouse } from '../../data/presets';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { ArchitecturalModel, HousePresetSpec } from '../../types/architectural';
import { DesignFilter } from '../../utils/router';

interface DesignEntry {
  id: string;
  title: string;
  subtitle: string;
  style: string;
  estimate: string;
  featured: boolean;
  isSavedSession: boolean;
  bedrooms: number;
  bathrooms: number;
  floors: number;
  area_sqft: number;
  categoryTag: '3bhk' | '4bhk' | '5bhk' | 'villas' | 'custom';
  model: ArchitecturalModel;
  highlights: string[];
}

const MiniBlueprintPreview: React.FC<{ model: ArchitecturalModel }> = ({ model }) => {
  const fl = model.floors[0];
  const { vb, walls, doors, rooms, furniture } = useMemo(() => {
    if (!fl || fl.walls.length === 0) {
      return { vb: '0 0 12 10', walls: [], doors: [], rooms: [], furniture: [] };
    }
    let minX = Infinity,
      minZ = Infinity,
      maxX = -Infinity,
      maxZ = -Infinity;
    for (const w of fl.walls) {
      minX = Math.min(minX, w.start.x, w.end.x);
      maxX = Math.max(maxX, w.start.x, w.end.x);
      minZ = Math.min(minZ, w.start.z, w.end.z);
      maxZ = Math.max(maxZ, w.start.z, w.end.z);
    }
    const pad = 1.1;
    const vw = Math.max(4, maxX - minX + pad * 2);
    const vh = Math.max(4, maxZ - minZ + pad * 2);
    return {
      vb: `${minX - pad} ${minZ - pad} ${vw} ${vh}`,
      walls: fl.walls,
      doors: fl.doors,
      rooms: fl.rooms,
      furniture: fl.furniture,
    };
  }, [fl]);

  return (
    <svg viewBox={vb} className="h-44 w-full rounded-xl bg-[#070B14] border border-[#1E293B]">
      {rooms.map((r) => (
        <polygon
          key={r.id}
          points={r.polygon.map((p) => `${p.x},${p.z}`).join(' ')}
          fill={r.room_type === 'bathroom' ? 'rgba(56,189,248,0.14)' : 'rgba(217,179,130,0.09)'}
          stroke="rgba(148,163,184,0.18)"
          strokeWidth={0.05}
        />
      ))}
      {furniture.map((f) => (
        <rect
          key={f.id}
          x={f.position.x - f.width / 2}
          y={f.position.z - f.depth / 2}
          width={f.width}
          height={f.depth}
          rx={0.08}
          fill="rgba(226,232,240,0.22)"
          transform={`rotate(${(f.rotation_y * 180) / Math.PI} ${f.position.x} ${f.position.z})`}
        />
      ))}
      {walls.map((w) => (
        <line
          key={w.id}
          x1={w.start.x}
          y1={w.start.z}
          x2={w.end.x}
          y2={w.end.z}
          stroke={w.wall_type === 'exterior' ? '#E2E8F0' : '#94A3B8'}
          strokeWidth={Math.max(0.14, w.thickness)}
          strokeLinecap="round"
        />
      ))}
      {doors.map((d) => (
        <circle key={d.id} cx={d.position.x} cy={d.position.z} r={0.22} fill="#00F0FF" opacity={0.9} />
      ))}
    </svg>
  );
};

export const DesignsPage: React.FC<{ onOpenUpload: () => void }> = ({ onOpenUpload }) => {
  const {
    model: activeModel,
    savedSessions,
    selectedDesignId,
    designFilter,
    setDesignFilter,
    navigateToPath,
    openDesignSession,
  } = useFloorPlanStore();

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const entries: DesignEntry[] = useMemo(() => {
    const map = new Map<string, DesignEntry>();

    // Curated presets
    const toTag = (p: HousePresetSpec): DesignEntry['categoryTag'] => {
      if (p.id === '3bhk') return '3bhk';
      if (p.id === '4bhk') return '4bhk';
      if (p.id === '5bhk') return '5bhk';
      return 'villas';
    };

    for (const p of HOUSE_PRESETS) {
      const m = createSampleHouse(p.id);
      const id = m.project_id;
      map.set(id, {
        id,
        title: p.title,
        subtitle: p.subtitle,
        style: p.style || 'Modern Architecture',
        estimate: p.estimate || 'Turnkey Ready',
        featured: Boolean(p.featured),
        isSavedSession: Boolean(savedSessions[id]),
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        floors: p.floors,
        area_sqft: p.area_sqft,
        categoryTag: toTag(p),
        model: savedSessions[id] || m,
        highlights: p.highlights || ['Flat Roof', 'Doorway Walk', 'Night Sky & Lights'],
      });
    }

    // Add user-uploaded / custom design sessions
    for (const [sid, sm] of Object.entries(savedSessions)) {
      if (map.has(sid)) continue;
      const totalSqft = sm.floors.reduce(
        (acc, fl) => acc + fl.rooms.reduce((rs, rm) => rs + (rm.area_sqft || 0), 0),
        0
      );
      const beds = sm.floors.reduce(
        (acc, fl) => acc + fl.rooms.filter((r) => r.room_type === 'bedroom').length,
        0
      );
      const baths = sm.floors.reduce(
        (acc, fl) => acc + fl.rooms.filter((r) => r.room_type === 'bathroom').length,
        0
      );
      map.set(sid, {
        id: sid,
        title: sm.name || `Custom Plan (${sid})`,
        subtitle: `${sm.floors.length} Story · ${sm.floors[0]?.rooms.length || 0} Rooms · Saved Session`,
        style: 'Custom Uploaded / Edited Plan',
        estimate: 'Custom Session',
        featured: false,
        isSavedSession: true,
        bedrooms: Math.max(1, beds),
        bathrooms: Math.max(1, baths),
        floors: sm.floors.length,
        area_sqft: Math.round(totalSqft),
        categoryTag: 'custom',
        model: sm,
        highlights: ['Zero-Overlap Verified', 'Session Persisted', 'Editable 2D/3D'],
      });
    }

    return Array.from(map.values());
  }, [savedSessions]);

  const filtered = useMemo(() => {
    return entries.filter((item) => {
      if (designFilter === 'featured') return item.featured;
      if (designFilter === 'saved') return item.isSavedSession;
      if (designFilter === '3bhk') return item.categoryTag === '3bhk';
      if (designFilter === '4bhk') return item.categoryTag === '4bhk';
      if (designFilter === '5bhk') return item.categoryTag === '5bhk';
      if (designFilter === 'villas') return item.categoryTag === 'villas';
      return true;
    });
  }, [entries, designFilter]);

  const inspected = useMemo(
    () => (selectedDesignId ? entries.find((e) => e.id === selectedDesignId) || null : null),
    [entries, selectedDesignId]
  );

  const copyShareUrl = (designId: string) => {
    const url = `${window.location.origin}/studio/${encodeURIComponent(designId)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(designId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const tabs: { id: DesignFilter; label: string }[] = [
    { id: 'all', label: 'All Designs' },
    { id: 'featured', label: 'Featured' },
    { id: 'villas', label: 'Luxury Villas' },
    { id: '3bhk', label: '3 BHK' },
    { id: '4bhk', label: '4 BHK' },
    { id: '5bhk', label: '5 BHK' },
    { id: 'saved', label: 'My Sessions' },
  ];

  return (
    <div className="min-h-screen w-full bg-[#070A11] text-[#F1F5F9] overflow-y-auto">
      <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between border-b border-[#1F2942] bg-[#070A11]/92 px-4 sm:px-6 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigateToPath('/')}
            className="flex items-center gap-2 text-left hover:opacity-90"
          >
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-[#00F0FF]/15 text-[#00F0FF] ring-1 ring-[#00F0FF]/40">
              <Boxes className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="text-base sm:text-lg font-black tracking-tight text-white">
              2<span className="text-[#00F0FF]">builders</span>
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-1 rounded-xl border border-[#1F2942] bg-[#0D1322] p-1">
            <button
              onClick={() => navigateToPath('/')}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold text-[#94A3B8] hover:text-white"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
            <button
              onClick={() => navigateToPath('/designs')}
              className="flex items-center gap-1.5 rounded-lg bg-[#00F0FF] px-3 py-1 text-xs font-bold text-[#070A14]"
            >
              <Star className="h-3.5 w-3.5" />
              <span>Designs &amp; Featured</span>
            </button>
            <button
              onClick={() => navigateToPath(`/studio/${encodeURIComponent(activeModel.project_id)}`)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold text-[#94A3B8] hover:text-white"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Studio</span>
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenUpload}
            className="flex items-center gap-1.5 rounded-xl border border-[#1F2942] bg-[#111726] px-3 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF] hover:text-[#00F0FF]"
          >
            <UploadCloud className="h-3.5 w-3.5 text-[#00F0FF]" />
            <span className="hidden sm:inline">Upload 2D Plan</span>
          </button>
          <button
            onClick={() => navigateToPath(`/studio/${encodeURIComponent(activeModel.project_id)}`)}
            className="flex items-center gap-1.5 rounded-xl bg-[#00F0FF] px-3.5 py-2 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF]"
          >
            <span>Open Active Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Hero / Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1F2942] pb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#FBBF24]">
              <Sparkles className="h-3 w-3" />
              <span>REAL ESTATE &amp; ARCHITECTURAL DESIGN CATALOG</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Featured Residences, Villas &amp; Saved Sessions
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              Every design has its own shareable session ID (`/studio/&lt;id&gt;` &amp; `/designs/&lt;id&gt;`) with staged furniture, flat roof &amp; doorway walkthrough.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setDesignFilter(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  designFilter === t.id
                    ? 'bg-[#00F0FF] text-[#070A14] font-bold shadow'
                    : 'border border-[#1F2942] bg-[#0D1322] text-[#94A3B8] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Design Permalink Sheet (when visiting /designs/:id) */}
        {inspected && (
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 rounded-2xl border border-[#00F0FF]/45 bg-[#0D1322] p-5 shadow-2xl"
          >
            <div className="lg:col-span-5">
              <MiniBlueprintPreview model={inspected.model} />
            </div>
            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {inspected.featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#FBBF24]">
                      <Star className="h-3 w-3 fill-[#FBBF24]" /> FEATURED DESIGN
                    </span>
                  )}
                  <span className="rounded-full border border-[#1F2942] bg-[#070A11] px-2.5 py-0.5 font-mono text-[10px] text-[#00F0FF]">
                    ID: {inspected.id}
                  </span>
                  <span className="text-xs font-semibold text-[#10B981]">{inspected.estimate}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white">{inspected.title}</h2>
                <p className="text-xs sm:text-sm text-[#94A3B8]">
                  {inspected.style} · {inspected.subtitle}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  <div className="rounded-xl bg-[#070A11] p-2.5 border border-[#1F2942]">
                    <div className="text-[10px] text-[#64748B]">Area</div>
                    <div className="font-mono text-sm font-bold text-white">{inspected.area_sqft} ft²</div>
                  </div>
                  <div className="rounded-xl bg-[#070A11] p-2.5 border border-[#1F2942]">
                    <div className="text-[10px] text-[#64748B]">Bedrooms</div>
                    <div className="font-mono text-sm font-bold text-white">{inspected.bedrooms} Beds</div>
                  </div>
                  <div className="rounded-xl bg-[#070A11] p-2.5 border border-[#1F2942]">
                    <div className="text-[10px] text-[#64748B]">Bathrooms</div>
                    <div className="font-mono text-sm font-bold text-white">{inspected.bathrooms} Baths</div>
                  </div>
                  <div className="rounded-xl bg-[#070A11] p-2.5 border border-[#1F2942]">
                    <div className="text-[10px] text-[#64748B]">Levels</div>
                    <div className="font-mono text-sm font-bold text-white">{inspected.floors} Floor{inspected.floors > 1 ? 's' : ''}</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => openDesignSession(inspected.id, 'studio')}
                  className="flex items-center gap-1.5 rounded-xl bg-[#00F0FF] px-4 py-2 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF]"
                >
                  <span>Open in 3D Studio</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => copyShareUrl(inspected.id)}
                  className="flex items-center gap-1.5 rounded-xl border border-[#1F2942] bg-[#111726] px-3 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF]"
                >
                  {copiedId === inspected.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#10B981]" />
                      <span className="text-[#10B981]">Copied Session Link</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#00F0FF]" />
                      <span>Copy /studio/{inspected.id}</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => navigateToPath('/designs')}
                  className="rounded-xl border border-[#1F2942] px-3 py-2 text-xs text-[#94A3B8] hover:text-white"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </motion.section>
        )}

        {/* Cards Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const isCurrent = activeModel.project_id === item.id;
            return (
              <motion.div
                key={item.id}
                whileHover={{ y: -3 }}
                className={`flex flex-col justify-between rounded-2xl border bg-[#0D1322] p-4 space-y-3 transition-colors ${
                  isCurrent || selectedDesignId === item.id
                    ? 'border-[#00F0FF] shadow-[0_0_24px_rgba(0,240,255,0.12)]'
                    : 'border-[#1F2942] hover:border-[#00F0FF]/55'
                }`}
              >
                <div className="space-y-3">
                  <div className="relative cursor-pointer" onClick={() => openDesignSession(item.id, 'designs')}>
                    <MiniBlueprintPreview model={item.model} />
                    {item.featured && (
                      <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#F59E0B] px-2 py-0.5 text-[10px] font-extrabold text-[#070A14]">
                        <Star className="h-2.5 w-2.5 fill-[#070A14]" /> Featured
                      </span>
                    )}
                    <span className="absolute right-2.5 bottom-2.5 rounded-md bg-[#070A14]/88 px-2 py-0.5 font-mono text-[9px] text-[#00F0FF] border border-[#00F0FF]/30">
                      #{item.id}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-white truncate">{item.title}</h3>
                      <span className="text-[11px] font-semibold text-[#10B981] shrink-0">{item.estimate}</span>
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-0.5">{item.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] font-mono text-[#CBD5E1]">
                    <span className="flex items-center gap-1">
                      <Maximize2 className="h-3 w-3 text-[#00F0FF]" /> {item.area_sqft} ft²
                    </span>
                    <span className="flex items-center gap-1">
                      <BedDouble className="h-3 w-3 text-[#00F0FF]" /> {item.bedrooms}
                    </span>
                    <span className="flex items-center gap-1">
                      <Bath className="h-3 w-3 text-[#00F0FF]" /> {item.bathrooms}
                    </span>
                    <span className="flex items-center gap-1">
                      <Layers className="h-3 w-3 text-[#00F0FF]" /> {item.floors}F
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {item.highlights.map((h) => (
                      <span
                        key={h}
                        className="rounded-md bg-[#111726] border border-[#1F2942] px-2 py-0.5 text-[10px] text-[#94A3B8]"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#1F2942]">
                  <button
                    onClick={() => openDesignSession(item.id, 'designs')}
                    className="flex items-center justify-center gap-1 rounded-xl border border-[#1F2942] bg-[#111726] px-3 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF] hover:text-white"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Specs</span>
                  </button>
                  <button
                    onClick={() => openDesignSession(item.id, 'studio')}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#00F0FF] px-3 py-2 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF]"
                  >
                    <span>Open Session</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => copyShareUrl(item.id)}
                    title="Copy Design Session URL"
                    className="rounded-xl border border-[#1F2942] bg-[#111726] p-2 text-[#94A3B8] hover:border-[#00F0FF] hover:text-[#00F0FF]"
                  >
                    {copiedId === item.id ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </section>
      </main>
    </div>
  );
};
