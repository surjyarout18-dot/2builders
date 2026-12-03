import React, { useEffect, useState } from 'react';
import { Check, Copy, Sparkles, Wand2, X } from 'lucide-react';
import { ArchitecturalModel, PromptTemplate } from '../../types/architectural';
import { PROMPT_TEMPLATES, createSampleHouse } from '../../data/presets';
import { fetchPromptTemplatesApi, generatePlanCandidatesApi } from '../../services/api';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

export const PromptToPlanModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { setModel, setCurrentPage } = useFloorPlanStore();
  const [templates, setTemplates] = useState<PromptTemplate[]>(PROMPT_TEMPLATES);
  const [category, setCategory] = useState<string>('All');
  const [prompt, setPrompt] = useState<string>(PROMPT_TEMPLATES[5].prompt);
  const [targetArea, setTargetArea] = useState<number>(135);
  const [bedrooms, setBedrooms] = useState<number>(3);
  const [bathrooms, setBathrooms] = useState<number>(2);
  const [floorsCount, setFloorsCount] = useState<number>(1);
  const [roofType, setRoofType] = useState<string>('gable');
  const [style, setStyle] = useState<string>('modern');
  const [candidates, setCandidates] = useState<ArchitecturalModel[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    fetchPromptTemplatesApi().then(setTemplates);
  }, [isOpen]);

  if (!isOpen) return null;

  const filtered =
    category === 'All' ? templates : templates.filter((t) => t.category === category);

  const handleSelectTemplate = (t: PromptTemplate) => {
    setPrompt(t.prompt);
    setTargetArea(t.area_sqm);
    setBedrooms(t.bedrooms);
    setBathrooms(t.bathrooms);
    setRoofType(t.roof_type);
    setFloorsCount(t.category === 'House & Site Plan' && t.area_sqm >= 180 ? 2 : 1);
  };

  const handleCopyPrompt = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    try {
      const res = await generatePlanCandidatesApi({
        prompt,
        target_area_sqm: targetArea,
        bedrooms_count: bedrooms,
        bathrooms_count: bathrooms,
        floors_count: floorsCount,
        style,
        roof_type: roofType,
      });
      setCandidates(res.candidates || []);
    } catch {
      // Offline fallback with distinct house archetypes
      setCandidates([
        createSampleHouse('villa'),
        createSampleHouse('duplex'),
        createSampleHouse('studio'),
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyCandidate = (m: ArchitecturalModel) => {
    setModel(m);
    setCurrentPage('studio');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="flex h-[90vh] w-full max-w-6xl flex-col rounded-2xl border border-[#1F2942] bg-[#111726] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1F2942] bg-[#0A0D14] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00F0FF]/15 text-[#00F0FF]">
              <Wand2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#F1F5F9]">
                AI Floor Plan Prompt Studio &amp; 3D House Generator
              </h2>
              <p className="text-xs text-[#94A3B8]">
                15 curated 2D, 3D Cutaway &amp; House Plan prompts — generates zero-overlap editable 3D houses
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#1F2942] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left: 15 Prompt Templates */}
          <div className="lg:col-span-5 border-r border-[#1F2942] bg-[#0B101D] flex flex-col overflow-hidden">
            <div className="flex items-center gap-1.5 border-b border-[#1F2942] p-3 overflow-x-auto">
              {['All', '2D Floor Plan', '3D Cutaway Plan', 'House & Site Plan'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    category === cat
                      ? 'bg-[#00F0FF] text-[#070A14]'
                      : 'bg-[#161F33] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {filtered.map((t) => (
                <div
                  key={t.id}
                  onClick={() => handleSelectTemplate(t)}
                  className="cursor-pointer rounded-xl border border-[#1F2942] bg-[#111726] p-3 hover:border-[#00F0FF]/60 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#F1F5F9]">{t.title}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyPrompt(t.id, t.prompt);
                      }}
                      title="Copy AI Prompt"
                      className="flex items-center gap-1 rounded bg-[#1F2942] px-2 py-0.5 text-[10px] text-[#CBD5E1] hover:text-[#00F0FF]"
                    >
                      {copiedId === t.id ? <Check className="h-3 w-3 text-[#10B981]" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedId === t.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-[#00F0FF]">
                    <span>{t.category}</span>
                    <span>·</span>
                    <span>{t.area_sqm}m²</span>
                    <span>·</span>
                    <span>{t.bedrooms}BR / {t.bathrooms}BA</span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#94A3B8] line-clamp-2">{t.prompt}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Parameters + Generated Candidates */}
          <div className="lg:col-span-7 flex flex-col overflow-y-auto p-5 space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#CBD5E1] block mb-1.5">
                Architectural Prompt Brief
              </label>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full rounded-xl border border-[#1F2942] bg-[#0A0D14] p-3 text-xs text-[#F1F5F9] focus:border-[#00F0FF] outline-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="text-[#94A3B8] block mb-1">Area (m²)</label>
                <input
                  type="number"
                  min={40}
                  max={360}
                  value={targetArea}
                  onChange={(e) => setTargetArea(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#0A0D14] px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[#94A3B8] block mb-1">Bedrooms</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#0A0D14] px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[#94A3B8] block mb-1">Bathrooms</label>
                <input
                  type="number"
                  min={1}
                  max={4}
                  value={bathrooms}
                  onChange={(e) => setBathrooms(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#0A0D14] px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[#94A3B8] block mb-1">Stories</label>
                <select
                  value={floorsCount}
                  onChange={(e) => setFloorsCount(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#0A0D14] px-2 py-1.5 text-white"
                >
                  <option value={1}>1 Story</option>
                  <option value={2}>2 Stories</option>
                </select>
              </div>
              <div>
                <label className="text-[#94A3B8] block mb-1">Roof</label>
                <select
                  value={roofType}
                  onChange={(e) => setRoofType(e.target.value)}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#0A0D14] px-2 py-1.5 text-white"
                >
                  <option value="gable">Gable</option>
                  <option value="hip">Hip</option>
                  <option value="shed">Shed</option>
                  <option value="flat">Flat</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#94A3B8]">Finish:</span>
                {['modern', 'contemporary_warm', 'mediterranean'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStyle(st)}
                    className={`rounded-lg px-2.5 py-1 capitalize ${
                      style === st ? 'bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40' : 'bg-[#0A0D14] text-[#94A3B8]'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <button
                onClick={handleGenerate}
                disabled={isLoading}
                className="flex items-center gap-2 rounded-xl bg-[#00F0FF] px-4 py-2 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isLoading ? 'Synthesizing...' : 'Generate 3 House Models'}</span>
              </button>
            </div>

            {candidates.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                {candidates.map((cand) => {
                  const fl = cand.floors[0];
                  const totalSqm = cand.floors.reduce(
                    (sum, f) => sum + f.rooms.reduce((rs, r) => rs + r.area_sqm, 0),
                    0
                  );
                  return (
                    <div
                      key={cand.project_id}
                      className="flex flex-col justify-between rounded-xl border border-[#1F2942] bg-[#0A0D14] p-4"
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{cand.name}</div>
                        <div className="mt-1 font-mono text-[11px] text-[#00F0FF]">
                          {totalSqm.toFixed(0)} m² · {cand.floors.length} Story · {fl?.rooms.length || 0} Rooms
                        </div>
                        <div className="mt-2 space-y-1">
                          {fl?.rooms.slice(0, 4).map((r) => (
                            <div key={r.id} className="flex justify-between text-[11px] text-[#94A3B8]">
                              <span>{r.name}</span>
                              <span className="font-mono">{r.area_sqm.toFixed(1)}m²</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => handleApplyCandidate(cand)}
                        className="mt-4 w-full rounded-lg bg-[#10B981] py-2 text-xs font-bold text-[#070A14] hover:bg-[#34D399]"
                      >
                        Open in 2D / 3D Studio
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
