import React, { useMemo, useState, useEffect } from 'react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { Compass, ChevronDown } from 'lucide-react';

export const WalkthroughMinimap: React.FC = () => {
  const {
    model,
    activeFloorIndex,
    walkthroughPosition,
    companionPos,
    companionEnabled,
    tapNavigateTo,
    isFirstPerson,
  } = useFloorPlanStore();
  const floor = model.floors[activeFloorIndex] || model.floors[0];
  const [expanded, setExpanded] = useState<boolean>(false);

  useEffect(() => {
    if (isFirstPerson) setExpanded(true);
  }, [isFirstPerson]);

  const bounds = useMemo(() => {
    const pts = floor?.walls.flatMap((w) => [w.start, w.end]) || [];
    if (pts.length === 0) return { minX: -1, maxX: 11, minZ: -1, maxZ: 9, w: 12, h: 10 };
    const minX = Math.min(...pts.map((p) => p.x)) - 1;
    const maxX = Math.max(...pts.map((p) => p.x)) + 1;
    const minZ = Math.min(...pts.map((p) => p.z)) - 1;
    const maxZ = Math.max(...pts.map((p) => p.z)) + 1;
    return { minX, maxX, minZ, maxZ, w: Math.max(1, maxX - minX), h: Math.max(1, maxZ - minZ) };
  }, [floor]);

  if (!floor) return null;

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        className="absolute bottom-14 md:bottom-4 right-3 md:right-4 z-20 flex items-center gap-1.5 rounded-xl border border-[#1F2942] bg-[#070A14]/90 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#00F0FF] shadow-xl backdrop-blur-xl hover:border-[#00F0FF]"
      >
        <Compass className="h-3.5 w-3.5" />
        <span>Tap Map</span>
      </button>
    );
  }

  const svgW = 176;
  const svgH = Math.min(140, Math.round((svgW * bounds.h) / bounds.w));
  const toX = (x: number) => ((x - bounds.minX) / bounds.w) * svgW;
  const toY = (z: number) => ((z - bounds.minZ) / bounds.h) * svgH;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const wx = (sx / svgW) * bounds.w + bounds.minX;
    const wz = (sy / svgH) * bounds.h + bounds.minZ;
    tapNavigateTo({ x: Number(wx.toFixed(2)), z: Number(wz.toFixed(2)) }, false);
  };

  const marker = isFirstPerson ? walkthroughPosition : companionEnabled ? companionPos : walkthroughPosition;

  return (
    <div className="absolute bottom-4 right-4 z-20 rounded-xl border border-[#1F2942] bg-[#070A14]/92 p-2.5 backdrop-blur-xl shadow-2xl">
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-mono text-[#94A3B8]">
        <span className="flex items-center gap-1 text-[#00F0FF] font-bold">
          <Compass className="h-3 w-3" /> TAP TO NAVIGATE
        </span>
        <button onClick={() => setExpanded(false)} className="rounded p-0.5 hover:bg-[#1F2942] hover:text-white">
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>
      <svg
        width={svgW}
        height={svgH}
        onClick={handleSvgClick}
        className="cursor-pointer rounded-lg bg-[#0D1322] border border-[#1F2942]"
      >
        {floor.rooms.map((r) => (
          <polygon
            key={r.id}
            points={r.polygon.map((p) => `${toX(p.x)},${toY(p.z)}`).join(' ')}
            fill="rgba(0,240,255,0.08)"
            stroke="rgba(148,163,184,0.22)"
            strokeWidth={1}
          />
        ))}
        {floor.walls.map((w) => (
          <line
            key={w.id}
            x1={toX(w.start.x)}
            y1={toY(w.start.z)}
            x2={toX(w.end.x)}
            y2={toY(w.end.z)}
            stroke="#E2E8F0"
            strokeWidth={w.wall_type === 'exterior' ? 2.2 : 1.3}
          />
        ))}
        {floor.doors.map((d) => (
          <circle key={d.id} cx={toX(d.position.x)} cy={toY(d.position.z)} r={2.4} fill="#10B981" />
        ))}
        <circle
          cx={toX(marker.x)}
          cy={toY(marker.z)}
          r={4.5}
          fill="#00F0FF"
          stroke="#0A0D14"
          strokeWidth={1.5}
        />
      </svg>
    </div>
  );
};
