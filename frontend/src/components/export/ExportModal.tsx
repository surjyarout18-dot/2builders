import React, { useState } from 'react';
import { Box, Download, FileCode, FileText, Layers, X } from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import {
  exportAutoCadDxf,
  exportFloorPlanSvg,
  exportHouseGlb,
  exportHouseObj,
  exportProjectJson,
  exportSpecificationPdf,
} from '../../utils/exporter';

export const ExportModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { model, activeFloorIndex } = useFloorPlanStore();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const run = async (id: string, fn: () => Promise<void> | void) => {
    setBusy(id);
    setError(null);
    try {
      await fn();
    } catch (e: any) {
      setError(e?.message || 'Export failed');
    } finally {
      setBusy(null);
    }
  };

  const items = [
    { id: 'glb', title: '3D Binary glTF (.glb)', desc: 'Blender, Unity, Unreal Engine & Three.js ready', icon: Box, action: () => exportHouseGlb(model) },
    { id: 'obj', title: 'Wavefront 3D (.obj)', desc: 'Universal 3D mesh geometry', icon: Layers, action: () => exportHouseObj(model) },
    { id: 'dxf', title: 'AutoCAD Vector (.dxf)', desc: '2D CAD walls for AutoCAD & Revit', icon: FileCode, action: () => exportAutoCadDxf(model, activeFloorIndex) },
    { id: 'svg', title: '2D Blueprint (.svg)', desc: 'Crisp scalable architectural floor plan', icon: FileText, action: () => exportFloorPlanSvg(model, activeFloorIndex) },
    { id: 'pdf', title: 'House Spec Sheet (.pdf)', desc: 'Room schedule and area summary', icon: FileText, action: () => exportSpecificationPdf(model) },
    { id: 'json', title: '2builders Project (.json)', desc: 'Full editable parametric building model', icon: FileCode, action: () => exportProjectJson(model) },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-xl rounded-2xl border border-[#1F2942] bg-[#111726] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1F2942] bg-[#0A0D14] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Download className="h-5 w-5 text-[#00F0FF]" />
            <h2 className="text-base font-bold text-[#F1F5F9]">Export 2D Plan &amp; 3D House Model</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-[#94A3B8] hover:bg-[#1F2942]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                disabled={busy !== null}
                onClick={() => run(item.id, item.action)}
                className="flex items-start gap-3 rounded-xl border border-[#1F2942] bg-[#0A0D14] p-3.5 text-left hover:border-[#00F0FF] transition-all disabled:opacity-50"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#00F0FF]/10 text-[#00F0FF]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">
                    {busy === item.id ? 'Exporting...' : item.title}
                  </div>
                  <div className="text-[11px] text-[#94A3B8] mt-0.5">{item.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mx-5 mb-5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};
