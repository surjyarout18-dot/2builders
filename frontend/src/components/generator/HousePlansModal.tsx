import React, { useEffect, useState } from 'react';
import { Building2, Sparkles, X } from 'lucide-react';
import { ArchitecturalModel, HousePresetId, HousePresetSpec, RoofType } from '../../types/architectural';
import { HOUSE_PRESETS, createSampleHouse } from '../../data/presets';
import { fetchHousePresetsApi, generatePlanCandidatesApi } from '../../services/api';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

export const HousePlansModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { setModel, setCurrentPage, unitSystem } = useFloorPlanStore();
  const [presets, setPresets] = useState<HousePresetSpec[]>(HOUSE_PRESETS);
  const [selectedPreset, setSelectedPreset] = useState<HousePresetId>('3bhk');
  const [areaSqft, setAreaSqft] = useState<number>(1480);
  const [bedrooms, setBedrooms] = useState<number>(3);
  const [floorsCount, setFloorsCount] = useState<number>(1);
  const [roofType, setRoofType] = useState<RoofType>('flat');
  const [style, setStyle] = useState<string>('modern');
  const [candidates, setCandidates] = useState<ArchitecturalModel[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    fetchHousePresetsApi().then(setPresets);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelectPreset = (p: HousePresetSpec) => {
    setSelectedPreset(p.id);
    setAreaSqft(p.area_sqft);
    setBedrooms(p.bedrooms);
    setFloorsCount(p.floors);
    setRoofType(p.roof_type);
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    try {
      const targetSqm = Number((areaSqft / 10.7639).toFixed(1));
      const res = await generatePlanCandidatesApi({
        preset_id: selectedPreset,
        target_area_sqm: targetSqm,
        bedrooms_count: bedrooms,
        floors_count: floorsCount,
        style,
        roof_type: roofType,
      });
      setCandidates(res.candidates || []);
    } catch {
      setCandidates([
        createSampleHouse(selectedPreset),
        createSampleHouse(selectedPreset === '3bhk' ? '4bhk' : '5bhk'),
        createSampleHouse('villa_courtyard'),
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-2 sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-2xl border border-[#1F2942] bg-[#111726] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1F2942] bg-[#0A0D14] px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00F0FF]/15 text-[#00F0FF]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#F1F5F9]">
                3BHK, 4BHK, 5BHK &amp; Luxury Villas
              </h2>
              <p className="text-[11px] text-[#94A3B8]">
                Instant zero-overlap house plans in feet (ft) with flat roof &amp; night lighting
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#1F2942] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Quick Archetype Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {presets.map((p) => {
              const active = selectedPreset === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => handleSelectPreset(p)}
                  className={`cursor-pointer rounded-xl border p-3 transition-all ${
                    active
                      ? 'border-[#00F0FF] bg-[#00F0FF]/10'
                      : 'border-[#1F2942] bg-[#0A0D14] hover:border-[#38BDF8]'
                  }`}
                >
                  <div className="text-xs font-bold text-white">{p.title}</div>
                  <div className="mt-1 font-mono text-[10px] text-[#00F0FF]">
                    {p.area_sqft.toLocaleString()} sq ft · {p.floors}F
                  </div>
                  <div className="mt-1 text-[10px] text-[#94A3B8]">{p.subtitle}</div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleApplyCandidate(createSampleHouse(p.id));
                    }}
                    className="mt-2.5 w-full rounded-lg bg-[#161F33] py-1.5 text-[11px] font-semibold text-[#F1F5F9] hover:bg-[#00F0FF] hover:text-[#070A14]"
                  >
                    Load Now
                  </button>
                </div>
              );
            })}
          </div>

          {/* Customizer Controls */}
          <div className="rounded-xl border border-[#1F2942] bg-[#0A0D14] p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="text-[#94A3B8] block mb-1">Area (sq ft)</label>
                <input
                  type="number"
                  min={800}
                  max={6000}
                  step={50}
                  value={areaSqft}
                  onChange={(e) => setAreaSqft(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#111726] px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[#94A3B8] block mb-1">Bedrooms</label>
                <input
                  type="number"
                  min={3}
                  max={5}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#111726] px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[#94A3B8] block mb-1">Stories</label>
                <select
                  value={floorsCount}
                  onChange={(e) => setFloorsCount(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#111726] px-2 py-1.5 text-white"
                >
                  <option value={1}>1 Story</option>
                  <option value={2}>2 Stories</option>
                </select>
              </div>
              <div>
                <label className="text-[#94A3B8] block mb-1">Roof Type</label>
                <select
                  value={roofType}
                  onChange={(e) => setRoofType(e.target.value as RoofType)}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#111726] px-2 py-1.5 text-white"
                >
                  <option value="flat">Flat Roof (Default)</option>
                  <option value="gable">Gable Roof</option>
                  <option value="hip">Hip Roof</option>
                  <option value="shed">Shed Roof</option>
                </select>
              </div>
              <div>
                <label className="text-[#94A3B8] block mb-1">Exterior</label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full rounded-lg border border-[#1F2942] bg-[#111726] px-2 py-1.5 text-white"
                >
                  <option value="modern">Modern Stucco</option>
                  <option value="villa">Luxury Villa</option>
                  <option value="timber">Warm Timber</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleGenerate}
                disabled={isLoading}
                className="flex items-center gap-2 rounded-xl bg-[#00F0FF] px-4 py-2 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isLoading ? 'Generating...' : 'Generate 3 Variations'}</span>
              </button>
            </div>
          </div>

          {/* Generated Variations */}
          {candidates.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {candidates.map((cand) => {
                const fl = cand.floors[0];
                const totalSqft = cand.floors.reduce(
                  (sum, f) => sum + f.rooms.reduce((rs, r) => rs + r.area_sqft, 0),
                  0
                );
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
                        {unitSystem === 'imperial'
                          ? `${totalSqft.toFixed(0)} sq ft`
                          : `${totalSqm.toFixed(0)} m²`}{' '}
                        · {cand.floors.length} Story · {fl?.rooms.length || 0} Rooms
                      </div>
                      <div className="mt-2 space-y-1">
                        {fl?.rooms.slice(0, 5).map((r) => (
                          <div key={r.id} className="flex justify-between text-[11px] text-[#94A3B8]">
                            <span>{r.name}</span>
                            <span className="font-mono">
                              {unitSystem === 'imperial' ? `${r.area_sqft.toFixed(0)} ft²` : `${r.area_sqm.toFixed(1)} m²`}
                            </span>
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
  );
};
