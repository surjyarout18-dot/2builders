import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { ParametricWallMesh } from '../viewer3d/ParametricWallMesh';
import { RoomFloorMesh } from '../viewer3d/RoomFloorMesh';
import { ParametricDoorMesh } from '../viewer3d/ParametricDoorMesh';
import { ParametricWindowMesh } from '../viewer3d/ParametricWindowMesh';
import { ParametricRoofMesh } from '../viewer3d/ParametricRoofMesh';
import { ParametricFurnitureMesh } from '../furniture/ParametricFurnitureMesh';
import { LightingEnvironment } from '../viewer3d/LightingEnvironment';
import { SiteGroundMesh } from '../viewer3d/SiteGroundMesh';
import { Home, Layers, Lightbulb, Moon, Sun } from 'lucide-react';

export const Hero3DPreview: React.FC = () => {
  const {
    model,
    isDollhouseView,
    toggleDollhouseView,
    toggleRoofVisibility,
    lightingPreset,
    setLightingPreset,
    setAllRoomLights,
  } = useFloorPlanStore();

  const floor = model.floors[0];
  const topFloor = model.floors[model.floors.length - 1];
  const pts = floor?.walls.flatMap((w) => [w.start, w.end]) || [];
  const cx = pts.length ? (Math.min(...pts.map((p) => p.x)) + Math.max(...pts.map((p) => p.x))) / 2 : 6;
  const cz = pts.length ? (Math.min(...pts.map((p) => p.z)) + Math.max(...pts.map((p) => p.z))) / 2 : 5;
  const anyLightOn = floor?.rooms.some((r) => r.light_on !== false) ?? true;

  return (
    <div className="relative h-[300px] sm:h-[430px] w-full overflow-hidden rounded-2xl border border-[#1F2942] bg-[#040711] shadow-2xl">
      <Canvas
        shadows
        camera={{ position: [cx + 12, 10, cz + 13], fov: 42 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
      >
        <LightingEnvironment />
        <OrbitControls
          target={[cx, 0.8, cz]}
          enableZoom={true}
          autoRotate
          autoRotateSpeed={0.5}
          maxPolarAngle={Math.PI / 2 - 0.05}
        />
        <SiteGroundMesh site={model.building.site} groundFloor={floor} />

        {model.floors.map((fl) => {
          const wallById = new Map(fl.walls.map((w) => [w.id, w]));
          return (
            <group key={fl.id} position={[0, fl.elevation, 0]}>
              {fl.rooms.map((r) => (
                <RoomFloorMesh key={r.id} room={r} showLabels={false} />
              ))}
              {fl.walls.map((w) => (
                <ParametricWallMesh
                  key={w.id}
                  wall={w}
                  doors={fl.doors}
                  windows={fl.windows}
                  allWalls={fl.walls}
                  isDollhouse={isDollhouseView}
                />
              ))}
              {fl.doors.map((d) => (
                <ParametricDoorMesh
                  key={d.id}
                  door={d}
                  hostWall={d.wall_id ? wallById.get(d.wall_id) : undefined}
                  isDollhouse={isDollhouseView}
                />
              ))}
              {fl.windows.map((win) => (
                <ParametricWindowMesh
                  key={win.id}
                  win={win}
                  hostWall={win.wall_id ? wallById.get(win.wall_id) : undefined}
                  isDollhouse={isDollhouseView}
                />
              ))}
              {fl.furniture.map((f) => (
                <ParametricFurnitureMesh key={f.id} item={f} />
              ))}
            </group>
          );
        })}
        {topFloor && <ParametricRoofMesh topFloor={topFloor} roof={model.building.roof} />}
      </Canvas>

      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="rounded-lg border border-[#1F2942] bg-[#0A0D14]/85 px-2.5 py-1 font-mono text-[10px] text-[#00F0FF] backdrop-blur-md">
          {model.name} · Drag to Orbit
        </div>
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            onClick={toggleDollhouseView}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-mono backdrop-blur-md ${
              isDollhouseView
                ? 'border-[#00F0FF]/50 bg-[#00F0FF]/20 text-[#00F0FF]'
                : 'border-[#1F2942] bg-[#0A0D14]/85 text-[#94A3B8]'
            }`}
          >
            <Layers className="h-3 w-3" />
            <span>{isDollhouseView ? 'Cutaway' : 'Full'}</span>
          </button>
          <button
            onClick={toggleRoofVisibility}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-mono backdrop-blur-md ${
              model.building.roof.visible
                ? 'border-[#10B981]/50 bg-[#10B981]/20 text-[#10B981]'
                : 'border-[#1F2942] bg-[#0A0D14]/85 text-[#94A3B8]'
            }`}
          >
            <Home className="h-3 w-3" />
            <span>Flat Roof</span>
          </button>
          <button
            onClick={() => setAllRoomLights(!anyLightOn)}
            title="Toggle Room Lights"
            className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-mono backdrop-blur-md ${
              anyLightOn
                ? 'border-[#F59E0B]/50 bg-[#F59E0B]/20 text-[#FDE047]'
                : 'border-[#1F2942] bg-[#0A0D14]/85 text-[#64748B]'
            }`}
          >
            <Lightbulb className="h-3 w-3" />
          </button>
          <button
            onClick={() => setLightingPreset(lightingPreset === 'night' ? 'day' : 'night')}
            title="Toggle Night Stars & Moon / Day"
            className="flex items-center gap-1 rounded-lg border border-[#1F2942] bg-[#0A0D14]/85 px-2 py-1 text-[11px] font-mono text-[#FDBA74] backdrop-blur-md"
          >
            {lightingPreset === 'night' ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
          </button>
        </div>
      </div>
    </div>
  );
};
