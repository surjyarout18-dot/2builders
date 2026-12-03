import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bath,
  BedDouble,
  Box,
  Boxes,
  Building2,
  CheckCircle2,
  Compass,
  FileImage,
  Home,
  Maximize2,
  Moon,
  ShieldCheck,
  Sparkles,
  Star,
  UploadCloud,
} from 'lucide-react';
import { HOUSE_PRESETS } from '../../data/presets';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { analyzeUploadApi } from '../../services/api';
import { Hero3DPreview } from './Hero3DPreview';

export const LandingPage: React.FC<{ onOpenHousePlans: () => void }> = ({
  onOpenHousePlans,
}) => {
  const {
    model: activeModel,
    setCurrentPage,
    setModel,
    loadSamplePlan,
    setUnderlayImage,
    navigateToPath,
    openDesignSession,
  } = useFloorPlanStore();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState<boolean>(false);
  const [stepLabel, setStepLabel] = useState<string>('');
  const [isDragActive, setIsDragActive] = useState<boolean>(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 26,
        opacity: 0,
        duration: 0.75,
        stagger: 0.09,
        ease: 'power3.out',
      });
      gsap.from('.hero-preview-box', {
        scale: 0.96,
        opacity: 0,
        duration: 0.85,
        delay: 0.15,
        ease: 'power3.out',
      });
      gsap.from('.feat-card', {
        y: 20,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        delay: 0.35,
        ease: 'power2.out',
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const handleFilePick = (file: File) => {
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setUnderlayImage(url);
  };

  const handleConvertPlan = async () => {
    if (!selectedFile) return;
    setIsConverting(true);
    setStepLabel('Vectorizing 2D walls, openings & rooms...');
    try {
      const m = await analyzeUploadApi(selectedFile, 0.02, selectedFile.name.replace(/\.[^/.]+$/, ''));
      setModel(m);
      if (previewUrl) setUnderlayImage(previewUrl);
      setCurrentPage('studio');
    } catch {
      loadSamplePlan('3bhk');
      setCurrentPage('studio');
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div ref={rootRef} className="min-h-screen w-full bg-[#070A11] text-[#F1F5F9] overflow-y-auto">
      <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between border-b border-[#1F2942] bg-[#070A11]/90 px-4 sm:px-6 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <button onClick={() => navigateToPath('/')} className="flex items-center gap-2.5 text-left">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-[#00F0FF]/15 text-[#00F0FF] ring-1 ring-[#00F0FF]/40">
              <Boxes className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg font-black tracking-tight text-white">
                2<span className="text-[#00F0FF]">builders</span>
              </span>
              <span className="hidden xl:inline-block rounded-full border border-[#10B981]/30 bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                Real Estate 3D Studio
              </span>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1 rounded-xl border border-[#1F2942] bg-[#0D1322] p-1">
            <button
              onClick={() => navigateToPath('/')}
              className="flex items-center gap-1.5 rounded-lg bg-[#00F0FF] px-3 py-1 text-xs font-bold text-[#070A14]"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
            <button
              onClick={() => navigateToPath('/designs')}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold text-[#94A3B8] hover:text-white"
            >
              <Star className="h-3.5 w-3.5 text-[#FBBF24]" />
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
            onClick={() => navigateToPath('/designs')}
            className="flex md:hidden items-center gap-1 rounded-xl border border-[#1F2942] bg-[#111726] px-2.5 py-2 text-xs font-semibold text-[#CBD5E1]"
          >
            <Star className="h-3.5 w-3.5 text-[#FBBF24]" />
            <span>Designs</span>
          </button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={onOpenHousePlans}
            className="hidden sm:flex items-center gap-1.5 rounded-xl border border-[#1F2942] bg-[#111726] px-3 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF] hover:text-[#00F0FF]"
          >
            <Building2 className="h-3.5 w-3.5 text-[#00F0FF]" />
            <span>Generator</span>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setCurrentPage('studio')}
            className="flex items-center gap-1.5 rounded-xl bg-[#00F0FF] px-3 sm:px-4 py-2 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF]"
          >
            <span>Open Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </motion.button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-10 space-y-8 sm:space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
          <div className="lg:col-span-6 space-y-4 sm:space-y-5">
            <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-[#00F0FF]/30 bg-[#00F0FF]/10 px-3 py-1 font-mono text-[10px] sm:text-[11px] font-semibold text-[#00F0FF]">
              <Moon className="h-3.5 w-3.5" />
              <span>FT SCALE · FLAT ROOF · NIGHT SKY &amp; ROOM LIGHTS</span>
            </div>

            <h1 className="hero-stagger text-3xl sm:text-5xl font-black tracking-tight leading-tight text-white">
              Turn Any{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00F0FF] to-[#38BDF8]">
                2D Floor Plan
              </span>{' '}
              into a Realistic 3D House Model.
            </h1>

            <p className="hero-stagger text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              Upload a floor plan image, draw in 2D (in feet or meters), or pick a ready-to-walk 3BHK, 4BHK, 5BHK, or Luxury Villa. Includes starry night sky with moon, per-room light switches, flat roof, doorway walkthrough, and mobile touch controls.
            </p>

            <div
              className={`hero-stagger rounded-2xl border p-4 sm:p-5 shadow-2xl space-y-3 transition-colors ${
                isDragActive ? 'border-[#00F0FF] bg-[#00F0FF]/5' : 'border-[#1F2942] bg-[#0D1322]'
              }`}
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragActive(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isDragActive) setIsDragActive(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragActive(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragActive(false);
                const dropped = e.dataTransfer?.files?.[0];
                if (dropped) handleFilePick(dropped);
              }}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#CBD5E1]">
                  <UploadCloud className="h-4 w-4 text-[#00F0FF]" />
                  Upload 2D Floor Plan Image
                </span>
                <span className="font-mono text-[10px] text-[#64748B]">PNG · JPG · WEBP</span>
              </div>

              <label
                className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 sm:p-5 text-center cursor-pointer transition-all ${
                  isDragActive
                    ? 'border-[#00F0FF] bg-[#00F0FF]/12 scale-[1.01]'
                    : 'border-[#1F2942] bg-[#070A11] hover:border-[#00F0FF]'
                }`}
              >
                {previewUrl ? (
                  <img src={previewUrl} alt="Uploaded plan" className="max-h-32 sm:max-h-36 rounded-lg object-contain" />
                ) : (
                  <>
                    <FileImage className="h-7 w-7 text-[#00F0FF] mb-2" />
                    <span className="text-xs font-semibold text-white">
                      {isDragActive ? 'Drop floor plan image here' : 'Tap or drag & drop your 2D floor plan image'}
                    </span>
                    <span className="text-[11px] text-[#64748B] mt-1">
                      Extracts walls, doors, windows &amp; rooms automatically
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleFilePick(e.target.files[0])}
                />
              </label>

              {selectedFile ? (
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  id="btn-convert-plan"
                  disabled={isConverting}
                  onClick={handleConvertPlan}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00F0FF] py-2.5 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{isConverting ? stepLabel : 'Convert Floor Plan to 3D House'}</span>
                </motion.button>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {[
                    { id: '3bhk' as const, label: '3BHK Home' },
                    { id: '4bhk' as const, label: '4BHK Home' },
                    { id: '5bhk' as const, label: '5BHK (2F)' },
                    { id: 'villa_courtyard' as const, label: 'Luxury Villa' },
                  ].map((item) => (
                    <motion.button
                      key={item.id}
                      whileHover={{ y: -2, borderColor: '#00F0FF' }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => { loadSamplePlan(item.id); setCurrentPage('studio'); }}
                      className="rounded-lg border border-[#1F2942] bg-[#111726] py-2 text-xs font-semibold text-[#CBD5E1] hover:text-[#00F0FF] transition-colors"
                    >
                      {item.label}
                    </motion.button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="hero-preview-box lg:col-span-6">
            <Hero3DPreview />
          </div>
        </div>

        {/* Featured Real Estate Designs Strip */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FBBF24]">
                <Star className="h-3.5 w-3.5 fill-[#FBBF24]" />
                <span>Featured Real Estate Designs</span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
                Architect-Staged Villas &amp; Multi-BHK Sessions
              </h2>
            </div>
            <button
              onClick={() => navigateToPath('/featured')}
              className="flex items-center gap-1.5 rounded-xl border border-[#1F2942] bg-[#0D1322] px-3.5 py-2 text-xs font-semibold text-[#00F0FF] hover:border-[#00F0FF]"
            >
              <span>Browse All Designs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {HOUSE_PRESETS.filter((p) => p.featured).map((p) => {
              const sid = p.design_id || `preset_${p.id}`;
              return (
                <motion.div
                  key={sid}
                  whileHover={{ y: -3 }}
                  className="flex flex-col justify-between rounded-2xl border border-[#1F2942] bg-[#0D1322] p-4 space-y-3 hover:border-[#00F0FF]/55 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] font-bold text-[#FBBF24]">
                        <Star className="h-2.5 w-2.5 fill-[#FBBF24]" /> Featured
                      </span>
                      <span className="font-mono text-[10px] text-[#00F0FF]">#{sid}</span>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{p.title}</h3>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5">{p.style} · {p.estimate}</p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-mono text-[#CBD5E1] pt-1">
                      <span className="flex items-center gap-1"><Maximize2 className="h-3 w-3 text-[#00F0FF]" /> {p.area_sqft} ft²</span>
                      <span className="flex items-center gap-1"><BedDouble className="h-3 w-3 text-[#00F0FF]" /> {p.bedrooms}</span>
                      <span className="flex items-center gap-1"><Bath className="h-3 w-3 text-[#00F0FF]" /> {p.bathrooms}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-[#1F2942]">
                    <button
                      onClick={() => openDesignSession(sid, 'designs')}
                      className="rounded-lg border border-[#1F2942] bg-[#111726] px-2.5 py-1.5 text-[11px] font-semibold text-[#CBD5E1] hover:border-[#00F0FF]"
                    >
                      Details
                    </button>
                    <button
                      onClick={() => openDesignSession(sid, 'studio')}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#00F0FF] px-3 py-1.5 text-[11px] font-bold text-[#070A14] hover:bg-[#00D1DF]"
                    >
                      <span>Launch 3D</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: ShieldCheck,
              title: 'Zero-Overlap Engine',
              desc: 'Collinear wall merging, X-crossing splits, flush L/T corners, and collision-checked doors & windows.',
            },
            {
              icon: Moon,
              title: 'Night Sky & Room Lights',
              desc: 'Starry night sky with glowing moon, warm interior lighting, and individual ON/OFF switches in every room.',
            },
            {
              icon: Compass,
              title: 'Doorway Walk & Robo',
              desc: 'Walk through open doors between rooms, tap to navigate, and watch Home Robo explore your house.',
            },
            {
              icon: Box,
              title: '3BHK, 4BHK, 5BHK & Villas',
              desc: 'Ready-made multi-room and 2-story villa plans in feet (ft) with flat roof and mobile touch UI.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <motion.div
                whileHover={{ y: -4 }}
                key={feat.title}
                className="feat-card rounded-2xl border border-[#1F2942] bg-[#0D1322] p-4 sm:p-5 space-y-2 transition-colors hover:border-[#00F0FF]/50"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00F0FF]/10 text-[#00F0FF]">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-white">{feat.title}</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{feat.desc}</p>
              </motion.div>
            );
          })}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1F2942] pt-5 text-xs text-[#64748B]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
            <span>2builders — 2D Floor Plan to 3D House Builder</span>
          </div>
          <span>Desktop &amp; Mobile Responsive · GLB / OBJ / DXF / SVG / PDF</span>
        </footer>
      </main>
    </div>
  );
};
