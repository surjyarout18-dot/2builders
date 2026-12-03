import React from 'react';
import { Layers, Plus } from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

export const FloorLevelBar: React.FC = () => {
  const { model, activeFloorIndex, setActiveFloorIndex, showAllFloors, toggleShowAllFloors, addFloorLevel } =
    useFloorPlanStore();

  return (
    <div className="pointer-events-auto absolute bottom-14 md:bottom-16 left-2 sm:left-1/2 sm:-translate-x-1/2 z-20 flex max-w-[calc(100%-16px)] items-center gap-1 overflow-x-auto scrollbar-none rounded-xl border border-[#1F2942] bg-[#070A14]/90 p-1 shadow-2xl backdrop-blur-xl">
      <button
        onClick={toggleShowAllFloors}
        title={showAllFloors ? 'Showing all stacked floors' : 'Isolating active floor'}
        className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-mono transition-colors ${
          showAllFloors ? 'bg-[#00F0FF]/15 text-[#00F0FF]' : 'text-[#94A3B8] hover:text-white'
        }`}
      >
        <Layers className="h-3.5 w-3.5" />
        <span>{showAllFloors ? 'All' : 'Solo'}</span>
      </button>

      <div className="h-4 w-[1px] bg-[#1F2942]" />

      {model.floors.map((fl, idx) => (
        <button
          key={fl.id}
          onClick={() => setActiveFloorIndex(idx)}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
            activeFloorIndex === idx
              ? 'bg-[#00F0FF] text-[#070A14] font-bold'
              : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
          }`}
        >
          {fl.name}
        </button>
      ))}

      <button
        onClick={addFloorLevel}
        title="Add Upper Floor Level"
        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#10B981] hover:bg-[#10B981]/15"
      >
        <Plus className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Story</span>
      </button>
    </div>
  );
};
