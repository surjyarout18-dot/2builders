import React, { useState } from 'react';
import {
  ArrowRight,
  Box,
  Boxes,
  CheckCircle2,
  Compass,
  FileImage,
  Layers,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Wand2,
} from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { analyzeUploadApi } from '../../services/api';
import { Hero3DPreview } from './Hero3DPreview';

export const LandingPage: React.FC<{ onOpenPromptStudio: () => void }> = ({
  onOpenPromptStudio,
}) => {
  const { setCurrentPage, setModel, loadSamplePlan, setUnderlayImage } = useFloorPlanStore();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState<boolean>(false);
  const [stepLabel, setStepLabel] = useState<string>('');

  const handleFilePick = (file: File) => {
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setUnderlayImage(url);
  };

  const handleConvertPlan = async () => {
    if (!selectedFile) return;
    setIsConverting(true);
    setStepLabel('Vectorizing 2D walls, openings & rooms and enforcing zero-overlap geometry...');
    try {
      const m = await analyzeUploadApi(selectedFile, 0.02, selectedFile.name.replace(/\.[^/.]+$/, ''));
      setModel(m);
      setCurrentPage('studio');
    } catch {
      loadSamplePlan('villa');
      setCurrentPage('studio');
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#070A11] text-[#F1F5F9] overflow-y-auto">
      {/* Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#1F2942] bg-[#070A11]/85 px-6 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00F0FF]/15 text-[#00F0FF] ring-1 ring-[#00F0FF]/40">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-tight text-white">
                2<span className="text-[#00F0FF]">builders</span>
              </span>
              <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                2D Floor Plan → 3D House
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenPromptStudio}
            className="hidden sm:flex items-center gap-1.5 rounded-xl border border-[#1F2942] bg-[#111726] px-3.5 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF] hover:text-[#00F0FF]"
          >
            <Wand2 className="h-3.5 w-3.5 text-[#00F0FF]" />
            <span>15 AI Floor Plan Prompts</span>
          </button>
          <button
            onClick={() => setCurrentPage('studio')}
            className="flex items-center gap-2 rounded-xl bg-[#00F0FF] px-4 py-2 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF]"
          >
            <span>Open 2D / 3D Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Main Hero */}
      <main className="mx-auto max-w-7xl px-6 py-10 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#00F0FF]/30 bg-[#00F0FF]/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#00F0FF]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>ZERO-OVERLAP GEOMETRY · PROPERTY EXPLORER 3D</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight text-white">
              Turn Any{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00F0FF] to-[#38BDF8]">
                2D Floor Plan
              </span>{' '}
              into a Realistic 3D House Model.
            </h1>

            <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              Upload a floor plan sketch or blueprint, draw in the precision 2D CAD editor, or generate from 15 architectural floor plan prompts. Built with strict non-overlapping walls, doors, windows, and room slabs.
            </p>

            {/* Direct Floor Plan Upload Card */}
            <div className="rounded-2xl border border-[#1F2942] bg-[#0D1322] p-5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#CBD5E1]">
                  <UploadCloud className="h-4 w-4 text-[#00F0FF]" />
                  Upload 2D Floor Plan Image
                </span>
                <span className="font-mono text-[10px] text-[#64748B]">PNG · JPG · WEBP</span>
              </div>

              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#1F2942] bg-[#070A11] p-5 text-center cursor-pointer hover:border-[#00F0FF] transition-all">
                {previewUrl ? (
                  <img src={previewUrl} alt="Uploaded plan" className="max-h-36 rounded-lg object-contain" />
                ) : (
                  <>
                    <FileImage className="h-7 w-7 text-[#00F0FF] mb-2" />
                    <span className="text-xs font-semibold text-white">
                      Click to select or drop your 2D floor plan image
                    </span>
                    <span className="text-[11px] text-[#64748B] mt-1">
                      Extracts walls, doors, windows &amp; room boundaries automatically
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
                <button
                  id="btn-convert-plan"
                  disabled={isConverting}
                  onClick={handleConvertPlan}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00F0FF] py-2.5 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{isConverting ? stepLabel : 'Convert Floor Plan to 3D House'}</span>
                </button>
              ) : (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    onClick={() => { loadSamplePlan('villa'); setCurrentPage('studio'); }}
                    className="rounded-lg border border-[#1F2942] bg-[#111726] py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF] hover:text-[#00F0FF]"
                  >
                    2BR Villa Demo
                  </button>
                  <button
                    onClick={() => { loadSamplePlan('duplex'); setCurrentPage('studio'); }}
                    className="rounded-lg border border-[#1F2942] bg-[#111726] py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF] hover:text-[#00F0FF]"
                  >
                    2-Story House
                  </button>
                  <button
                    onClick={() => { loadSamplePlan('studio'); setCurrentPage('studio'); }}
                    className="rounded-lg border border-[#1F2942] bg-[#111726] py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#00F0FF] hover:text-[#00F0FF]"
                  >
                    Studio Loft
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <Hero3DPreview />
          </div>
        </div>

        {/* Core Capabilities Grid */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            {
              icon: ShieldCheck,
              title: 'Zero-Overlap Engine',
              desc: 'Collinear wall merging, X-crossing splits, flush L/T corners, and collision-checked doors & windows.',
            },
            {
              icon: Layers,
              title: 'Property Explorer 3D',
              desc: 'Toggle cutaway dollhouse walls, pitched/hip/shed/flat roofs, room-by-room fly-to, and multi-floor views.',
            },
            {
              icon: Compass,
              title: 'First-Person Walkthrough',
              desc: 'Walk inside your house at eye level with WASD + mouse look and live 2D floor radar minimap.',
            },
            {
              icon: Box,
              title: '15 AI Prompt Templates',
              desc: 'Curated 2D blueprint, 3D cutaway, and house site prompts with instant editable 3D generation.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-[#1F2942] bg-[#0D1322] p-5 space-y-2"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00F0FF]/10 text-[#00F0FF]">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-white">{feat.title}</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </section>

        <footer className="flex flex-wrap items-center justify-between border-t border-[#1F2942] pt-6 text-xs text-[#64748B]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
            <span>2builders — Open 2D Floor Plan to 3D House Builder</span>
          </div>
          <span>Ready for GLB, OBJ, DXF, SVG, PDF &amp; Vercel Deployment</span>
        </footer>
      </main>
    </div>
  );
};
