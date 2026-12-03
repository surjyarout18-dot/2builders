import React from 'react';
import { Bot, Compass, Eye, Home, Layers, Moon, RotateCcw, Sun, Sunrise, Sunset, User } from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { LightingPreset } from '../../types/architectural';

interface ViewerControlsProps {
  onSetCameraView: (view: 'top' | 'iso' | 'front') => void;
}

const LIGHTING_ORDER: LightingPreset[] = ['morning', 'day', 'golden', 'night'];

export const ViewerControls: React.FC<ViewerControlsProps> = ({ onSetCameraView }) => {
  const {
    isDollhouseView,
    toggleDollhouseView,
    lightingPreset,
    setLightingPreset,
    isFirstPerson,
    toggleFirstPerson,
    model,
    toggleRoofVisibility,
    companionEnabled,
    toggleCompanion,
  } = useFloorPlanStore();

  const isRoofVisible = model.building.roof.visible;

  const cycleLighting = () => {
    const idx = LIGHTING_ORDER.indexOf(lightingPreset);
    setLightingPreset(LIGHTING_ORDER[(idx + 1) % LIGHTING_ORDER.length]);
  };

  const LightIcon =
    lightingPreset === 'morning'
      ? Sunrise
      : lightingPreset === 'golden'
      ? Sunset
      : lightingPreset === 'night'
      ? Moon
      : Sun;

  return (
    <div className="absolute right-4 top-4 z-20 flex flex-wrap items-center gap-1 rounded-xl border border-[#1F2942] bg-[#070A14]/90 p-1.5 shadow-2xl backdrop-blur-xl">
      <button
        onClick={() => onSetCameraView('top')}
        title="Top-Down Plan View"
        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
      >
        <Eye className="h-3.5 w-3.5" />
        <span>Top</span>
      </button>
      <button
        onClick={() => onSetCameraView('iso')}
        title="3D Isometric House View"
        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
      >
        <Compass className="h-3.5 w-3.5" />
        <span>Iso</span>
      </button>
      <button
        onClick={() => onSetCameraView('front')}
        title="Front Elevation"
        className="flex h-8 items-center rounded-lg px-2 text-xs font-mono text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
      >
        <span>Front</span>
      </button>

      <div className="mx-0.5 h-4 w-[1px] bg-[#1F2942]" />

      <button
        onClick={toggleRoofVisibility}
        title={isRoofVisible ? 'Hide Roof' : 'Show 3D Roof'}
        className={`flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono transition-all ${
          isRoofVisible
            ? 'bg-[#10B981] text-[#070A14] font-bold'
            : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
        }`}
      >
        <Home className="h-3.5 w-3.5" />
        <span>Roof</span>
      </button>

      <button
        onClick={toggleDollhouseView}
        title="Toggle Dollhouse Cutaway vs Full-Height Walls"
        className={`flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono transition-all ${
          isDollhouseView
            ? 'bg-[#00F0FF] text-[#070A14] font-bold'
            : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
        }`}
      >
        <Layers className="h-3.5 w-3.5" />
        <span>{isDollhouseView ? 'Cutaway' : 'Full Walls'}</span>
      </button>

      <button
        onClick={toggleCompanion}
        title={companionEnabled ? 'Hide Home Robo Companion' : 'Show Home Robo Companion'}
        className={`flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono transition-all ${
          companionEnabled
            ? 'bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40'
            : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
        }`}
      >
        <Bot className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Robo</span>
      </button>

      <button
        onClick={cycleLighting}
        title={`Lighting: ${lightingPreset} (click to cycle)`}
        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono text-[#FDBA74] hover:bg-[#1F2942]"
      >
        <LightIcon className="h-3.5 w-3.5" />
        <span className="capitalize hidden sm:inline">{lightingPreset}</span>
      </button>

      <button
        onClick={toggleFirstPerson}
        title="Walkthrough Mode (WASD + Doorway Pass-Through)"
        className={`flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono transition-all ${
          isFirstPerson
            ? 'bg-[#00F0FF] text-[#070A14] font-bold'
            : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
        }`}
      >
        <User className="h-3.5 w-3.5" />
        <span>Walk</span>
      </button>

      <button
        onClick={() => onSetCameraView('iso')}
        title="Reset Camera"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
