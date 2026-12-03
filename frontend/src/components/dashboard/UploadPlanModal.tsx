import React, { useState } from 'react';
import { FileImage, ShieldCheck, UploadCloud, X } from 'lucide-react';
import { AnimatedModal } from '../ui/AnimatedModal';
import { analyzeUploadApi } from '../../services/api';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

export const UploadPlanModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { setModel, setUnderlayImage, loadSamplePlan, setCurrentPage } = useFloorPlanStore();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [scale, setScale] = useState<number>(0.02);
  const [projectName, setProjectName] = useState<string>('My 2D Floor Plan House');
  const [loading, setLoading] = useState<boolean>(false);
  const [status, setStatus] = useState<string>('');
  const [isDragActive, setIsDragActive] = useState<boolean>(false);

  const onFilePick = (f: File) => {
    setFile(f);
    const url = URL.createObjectURL(f);
    setPreview(url);
    setUnderlayImage(url);
  };

  const handleConvert = async () => {
    if (!file) return;
    setLoading(true);
    setStatus('Detecting walls, openings & rooms and enforcing zero-overlap geometry...');
    try {
      const model = await analyzeUploadApi(file, scale, projectName);
      setModel(model);
      if (preview) setUnderlayImage(preview);
      setCurrentPage('studio');
      onClose();
    } catch {
      setStatus('Backend unavailable — loading editable parametric house template with your underlay...');
      setTimeout(() => {
        loadSamplePlan('3bhk');
        setCurrentPage('studio');
        setLoading(false);
        onClose();
      }, 600);
      return;
    }
    setLoading(false);
  };

  return (
    <AnimatedModal isOpen={isOpen} onClose={onClose} maxWidthClass="max-w-xl">
      <div className="w-full rounded-2xl border border-[#1F2942] bg-[#111726] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1F2942] bg-[#0A0D14] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <UploadCloud className="h-5 w-5 text-[#00F0FF]" />
            <h2 className="text-base font-bold text-[#F1F5F9]">Upload 2D Floor Plan Image</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-[#94A3B8] hover:bg-[#1F2942]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#CBD5E1] block mb-1">House Project Name</label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full rounded-lg border border-[#1F2942] bg-[#0A0D14] px-3 py-2 text-sm text-white outline-none focus:border-[#00F0FF]"
            />
          </div>

          <label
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
              if (dropped) onFilePick(dropped);
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 cursor-pointer transition-all ${
              isDragActive
                ? 'border-[#00F0FF] bg-[#00F0FF]/12 scale-[1.01]'
                : 'border-[#1F2942] bg-[#0A0D14] hover:border-[#00F0FF]'
            }`}
          >
            {preview ? (
              <img src={preview} alt="Floor plan preview" className="max-h-44 rounded-lg object-contain" />
            ) : (
              <>
                <FileImage className="h-8 w-8 text-[#00F0FF] mb-2" />
                <span className="text-sm font-semibold text-[#F1F5F9]">
                  {isDragActive ? 'Drop floor plan image here' : 'Drag & drop or choose 2D Floor Plan (PNG, JPG, WEBP)'}
                </span>
                <span className="text-xs text-[#64748B] mt-1">Underlay trace remains visible in 2D editor for fine tuning</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && onFilePick(e.target.files[0])}
            />
          </label>

          <div>
            <label className="text-xs font-semibold text-[#CBD5E1] block mb-1">
              Initial Drawing Scale ({scale} m/px — refine anytime with Scale tool)
            </label>
            <select
              value={scale}
              onChange={(e) => setScale(parseFloat(e.target.value))}
              className="w-full rounded-lg border border-[#1F2942] bg-[#0A0D14] px-3 py-2 text-xs text-white"
            >
              <option value={0.015}>High-Res Architectural Blueprint (0.015 m/px)</option>
              <option value={0.02}>Standard Floor Plan Image (0.020 m/px)</option>
              <option value={0.03}>Compact Sketch / Small Image (0.030 m/px)</option>
            </select>
          </div>

          {status && (
            <div className="flex items-center gap-2 rounded-lg bg-[#00F0FF]/10 px-3 py-2 text-xs text-[#00F0FF]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{status}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button onClick={onClose} className="rounded-xl border border-[#1F2942] px-4 py-2 text-xs text-[#94A3B8]">
              Cancel
            </button>
            <button
              disabled={!file || loading}
              onClick={handleConvert}
              className="rounded-xl bg-[#00F0FF] px-5 py-2 text-xs font-bold text-[#070A14] hover:bg-[#00D1DF] disabled:opacity-40"
            >
              {loading ? 'Converting...' : 'Convert to 3D House'}
            </button>
          </div>
        </div>
      </div>
    </AnimatedModal>
  );
};
