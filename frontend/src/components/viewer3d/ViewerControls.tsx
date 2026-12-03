import React from 'react';
import { Bot, Compass, Eye, Home, Layers, Lightbulb, Moon, RotateCcw, Sparkles, Sun, Sunrise, Sunset, User } from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { LightingPreset } from '../../types/architectural';

interface ViewerControlsProps {
  onSetCameraView: (view: 'top' | 'iso' | 'front') => void;
}

const LIGHTING_ORDER: LightingPreset[] = ['night', 'morning', 'day', 'golden'];

export const ViewerControls: React.FC<ViewerControlsProps> = ({ onSetCameraView }) => {
  const {
    model,
    activeFloorIndex,
    isDollhouseView,
    toggleDollhouseView,
    isRealisticMode,
    toggleRealisticMode,
    lightingPreset,
    setLightingPreset,
    isFirstPerson,
    toggleFirstPerson,
    toggleRoofVisibility,
    companionEnabled,
    toggleCompanion,
    setAllRoomLights,
  } = useFloorPlanStore();

  const isRoofVisible = model.building.roof.visible;
  const floor = model.floors[activeFloorIndex] || model.floors[0];
  const anyLightOn = floor?.rooms.some((r) => r.light_on !== false) ?? true;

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
    <div className="absolute right-2 sm:right-4 top-2 sm:top-4 z-20 flex max-w-[calc(100%-16px)] flex-nowrap items-center gap-0.5 overflow-x-auto scrollbar-none rounded-xl border border-[#1F2942] bg-[#070A14]/92 p-1 shadow-2xl backdrop-blur-xl">
      <button
        onClick={() => onSetCameraView('top')}
        title="Top View"
        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
      >
        <Eye className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Top</span>
      </button>
      <button
        onClick={() => onSetCameraView('iso')}
        title="3D Iso View"
        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
      >
        <Compass className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Iso</span>
      </button>
      <button
        onClick={() => onSetCameraView('front')}
        title="Front Elevation"
        className="hidden sm:flex h-8 items-center rounded-lg px-2 text-xs font-mono text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
      >
        <span>Front</span>
      </button>

      <div className="mx-0.5 h-4 w-[1px] bg-[#1F2942]" />

      <button
        onClick={toggleRoofVisibility}
        title={isRoofVisible ? 'Hide Flat Roof' : 'Show Flat Roof'}
        className={`flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono transition-all ${
          isRoofVisible
            ? 'bg-[#10B981] text-[#070A14] font-bold'
            : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
        }`}
      >
        <Home className="h-3.5 w-3.5" />
        <span className="hidden md:inline">Roof</span>
      </button>

      <button
        onClick={toggleDollhouseView}
        title="Cutaway vs Full Walls"
        className={`flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono transition-all ${
          isDollhouseView
            ? 'bg-[#00F0FF] text-[#070A14] font-bold'
            : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
        }`}
      >
        <Layers className="h-3.5 w-3.5" />
        <span className="hidden md:inline">{isDollhouseView ? 'Cutaway' : 'Full'}</span>
      </button>

      <button
        onClick={() => setAllRoomLights(!anyLightOn)}
        title={anyLightOn ? 'Turn All Room Lights OFF' : 'Turn All Room Lights ON'}
        className={`flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono transition-all ${
          anyLightOn
            ? 'bg-[#F59E0B]/20 text-[#FDE047] border border-[#F59E0B]/40'
            : 'text-[#64748B] hover:bg-[#1F2942] hover:text-white'
        }`}
      >
        <Lightbulb className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">{anyLightOn ? 'Lights ON' : 'Lights OFF'}</span>
      </button>

      <button
        onClick={toggleCompanion}
        title={companionEnabled ? 'Hide Home Robo' : 'Show Home Robo'}
        className={`flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono transition-all ${
          companionEnabled
            ? 'bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40'
            : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
        }`}
      >
        <Bot className="h-3.5 w-3.5" />
      </button>

      <button
        onClick={toggleRealisticMode}
        title={isRealisticMode ? 'Realistic Outdoor Environment (click for CAD Grid)' : 'CAD Grid Mode (click for Realistic Environment)'}
        className={`flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-mono transition-all ${
          isRealisticMode
            ? 'bg-gradient-to-r from-[#00F0FF] to-[#10B981] text-[#070A14] font-bold shadow'
            : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
        }`}
      >
        <Sparkles className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">{isRealisticMode ? 'Realistic' : 'CAD'}</span>
      </button>

      <button
        onClick={cycleLighting}
        title={`Sky: ${lightingPreset} (click to cycle)`}
        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono text-[#FDBA74] hover:bg-[#1F2942]"
      >
        <LightIcon className="h-3.5 w-3.5" />
        <span className="capitalize hidden sm:inline">{lightingPreset}</span>
      </button>

      <button
        onClick={toggleFirstPerson}
        title="Walkthrough Mode (WASD + Doors)"
        className={`flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-mono transition-all ${
          isFirstPerson
            ? 'bg-[#00F0FF] text-[#070A14] font-bold'
            : 'text-[#94A3B8] hover:bg-[#1F2942] hover:text-white'
        }`}
      >
        <User className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Walk</span>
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
