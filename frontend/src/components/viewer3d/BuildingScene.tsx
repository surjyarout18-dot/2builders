import React, { useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RotateCw, X } from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { ParametricWallMesh } from './ParametricWallMesh';
import { RoomFloorMesh } from './RoomFloorMesh';
import { ParametricDoorMesh } from './ParametricDoorMesh';
import { ParametricWindowMesh } from './ParametricWindowMesh';
import { ParametricStairMesh } from './ParametricStairMesh';
import { ParametricColumnMesh } from './ParametricColumnMesh';
import { ParametricRoofMesh } from './ParametricRoofMesh';
import { SiteGroundMesh } from './SiteGroundMesh';
import { LightingEnvironment } from './LightingEnvironment';
import { FirstPersonWalkthrough } from './FirstPersonWalkthrough';
import { ViewerControls } from './ViewerControls';
import { WalkthroughMinimap } from './WalkthroughMinimap';
import { HomeRobotAvatar } from './HomeRobotAvatar';
import { ParametricFurnitureMesh } from '../furniture/ParametricFurnitureMesh';

const CameraFlyController: React.FC<{ controlsRef: React.MutableRefObject<any>; projectId: string }> = ({
  controlsRef,
  projectId,
}) => {
  const { camera } = useThree();
  const { cameraTarget, clearCameraTarget, model, activeFloorIndex } = useFloorPlanStore();

  useEffect(() => {
    const fl = model.floors[activeFloorIndex] || model.floors[0];
    if (!fl || !controlsRef.current) return;
    const pts = fl.walls.flatMap((w) => [w.start, w.end]);
    if (pts.length === 0) return;

    const minX = Math.min(...pts.map((p) => p.x));
    const maxX = Math.max(...pts.map((p) => p.x));
    const minZ = Math.min(...pts.map((p) => p.z));
    const maxZ = Math.max(...pts.map((p) => p.z));
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const span = Math.max(8, maxX - minX, maxZ - minZ);

    camera.position.set(cx + span * 0.78, fl.elevation + span * 0.72, cz + span * 0.85);
    controlsRef.current.target.set(cx, fl.elevation + 0.4, cz);
    controlsRef.current.update();
  }, [projectId]);

  useEffect(() => {
    if (!cameraTarget || !controlsRef.current) return;
    camera.position.set(cameraTarget.posX, cameraTarget.posY, cameraTarget.posZ);
    controlsRef.current.target.set(cameraTarget.x, cameraTarget.y, cameraTarget.z);
    controlsRef.current.update();
    clearCameraTarget();
  }, [cameraTarget, camera, controlsRef, clearCameraTarget]);

  return null;
};

export const BuildingScene: React.FC = () => {
  const {
    model,
    activeFloorIndex,
    showAllFloors,
    isDollhouseView,
    isFirstPerson,
    setSelectedEntity,
    selectedEntity,
    navigateToRoom,
    unitSystem,
    tapMarker,
    pendingFurniture,
    setPendingFurniture,
    rotatePendingFurniture,
  } = useFloorPlanStore();

  const controlsRef = useRef<any>(null);
  const activeFloor = model.floors[activeFloorIndex] || model.floors[0];
  const visibleFloors = showAllFloors ? model.floors : activeFloor ? [activeFloor] : [];
  const topFloor = visibleFloors[visibleFloors.length - 1];

  const handleSetCameraView = (view: 'top' | 'iso' | 'front') => {
    if (!controlsRef.current || !activeFloor) return;
    const controls = controlsRef.current;
    const pts = activeFloor.walls.flatMap((w) => [w.start, w.end]);
    const minX = pts.length ? Math.min(...pts.map((p) => p.x)) : 0;
    const maxX = pts.length ? Math.max(...pts.map((p) => p.x)) : 10;
    const minZ = pts.length ? Math.min(...pts.map((p) => p.z)) : 0;
    const maxZ = pts.length ? Math.max(...pts.map((p) => p.z)) : 8;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const span = Math.max(8, maxX - minX, maxZ - minZ);

    controls.target.set(cx, activeFloor.elevation + 0.4, cz);
    if (view === 'top') {
      controls.object.position.set(cx, activeFloor.elevation + span * 1.4, cz + 0.01);
    } else if (view === 'front') {
      controls.object.position.set(cx, activeFloor.elevation + span * 0.35, cz + span * 1.25);
    } else {
      controls.object.position.set(cx + span * 0.78, activeFloor.elevation + span * 0.72, cz + span * 0.85);
    }
    controls.update();
  };

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#E2E8F0]">
      <ViewerControls onSetCameraView={handleSetCameraView} />

      {/* Pending Furniture Placement Banner */}
      {pendingFurniture && (
        <div className="absolute left-4 top-4 z-30 flex items-center gap-2 rounded-xl border border-[#00F0FF]/50 bg-[#070A14]/92 px-3.5 py-2 text-xs text-[#F1F5F9] shadow-2xl backdrop-blur-xl">
          <span>
            Tap any room floor to place <strong className="text-[#00F0FF]">{pendingFurniture.name}</strong>
          </span>
          <button
            onClick={rotatePendingFurniture}
            className="flex items-center gap-1 rounded-lg bg-[#161F33] px-2 py-1 text-[11px] font-semibold text-[#00F0FF] hover:bg-[#1F2942]"
          >
            <RotateCw className="h-3 w-3" />
            <span>Rotate</span>
          </button>
          <button
            onClick={() => setPendingFurniture(null)}
            className="rounded-lg p-1 text-[#94A3B8] hover:bg-[#1F2942] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <Canvas
        shadows
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
        camera={{ position: [16, 14, 16], fov: 42 }}
        onPointerMissed={() => setSelectedEntity({ type: null, id: null })}
      >
        <LightingEnvironment />

        {!isFirstPerson ? (
          <>
            <OrbitControls
              ref={controlsRef}
              makeDefault
              enableDamping
              dampingFactor={0.08}
              minDistance={2}
              maxDistance={90}
              maxPolarAngle={Math.PI / 2 - 0.03}
            />
            <CameraFlyController controlsRef={controlsRef} projectId={model.project_id} />
          </>
        ) : (
          activeFloor && (
            <FirstPersonWalkthrough
              walls={activeFloor.walls}
              doors={activeFloor.doors}
              eyeHeight={activeFloor.elevation + 1.65}
            />
          )
        )}

        <SiteGroundMesh site={model.building.site} groundFloor={model.floors[0]} />

        {visibleFloors.map((fl) => {
          const wallById = new Map(fl.walls.map((w) => [w.id, w]));
          return (
            <group key={fl.id} position={[0, fl.elevation, 0]}>
              {fl.rooms.map((room) => (
                <RoomFloorMesh key={room.id} room={room} showLabels={!isFirstPerson && fl.id === activeFloor?.id} />
              ))}
              {fl.walls.map((wall) => (
                <ParametricWallMesh
                  key={wall.id}
                  wall={wall}
                  doors={fl.doors}
                  windows={fl.windows}
                  allWalls={fl.walls}
                  isDollhouse={isDollhouseView}
                />
              ))}
              {fl.doors.map((door) => (
                <ParametricDoorMesh
                  key={door.id}
                  door={door}
                  hostWall={door.wall_id ? wallById.get(door.wall_id) : undefined}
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
              {fl.furniture.map((item) => (
                <ParametricFurnitureMesh key={item.id} item={item} />
              ))}
              {fl.stairs.map((stair) => (
                <ParametricStairMesh key={stair.id} stair={stair} />
              ))}
              {fl.columns.map((col) => (
                <ParametricColumnMesh key={col.id} column={col} isDollhouse={isDollhouseView} />
              ))}
            </group>
          );
        })}

        {/* Animated Human-Robo Companion walking through doorways */}
        {activeFloor && <HomeRobotAvatar elevation={activeFloor.elevation} />}

        {/* Tap-to-Navigate Destination Beacon */}
        {tapMarker && activeFloor && (
          <mesh position={[tapMarker.x, activeFloor.elevation + 0.03, tapMarker.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.18, 0.28, 32]} />
            <meshBasicMaterial color="#10B981" transparent opacity={0.85} />
          </mesh>
        )}

        {topFloor && <ParametricRoofMesh topFloor={topFloor} roof={model.building.roof} />}
      </Canvas>

      {activeFloor && activeFloor.rooms.length > 0 && (
        <div className="absolute bottom-4 left-4 z-20 flex max-w-[calc(100%-125px)] items-center gap-1.5 overflow-x-auto rounded-xl border border-[#1F2942] bg-[#070A14]/90 p-1.5 backdrop-blur-xl shadow-2xl">
          <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#64748B] shrink-0">
            Rooms
          </span>
          {activeFloor.rooms.map((r) => {
            const active = selectedEntity.type === 'room' && selectedEntity.id === r.id;
            const areaText =
              unitSystem === 'imperial' ? `${r.area_sqft.toFixed(0)} ft²` : `${r.area_sqm.toFixed(1)} m²`;
            return (
              <button
                key={r.id}
                onClick={() => navigateToRoom(r.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  active
                    ? 'bg-[#00F0FF] text-[#070A14] font-bold'
                    : 'bg-[#111726] text-[#CBD5E1] hover:bg-[#1F2942] hover:text-white'
                }`}
              >
                <span>{r.name}</span>
                <span className={`font-mono text-[10px] ${active ? 'text-[#070A14]/80' : 'text-[#64748B]'}`}>
                  {areaText}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {isFirstPerson && (
        <div className="absolute top-16 left-4 z-20 rounded-xl border border-[#00F0FF]/40 bg-[#070A14]/90 px-3.5 py-2 text-xs font-mono text-[#00F0FF] backdrop-blur-md">
          WASD / Arrows to walk through doors · Drag mouse to look · Click Tap Map to auto-walk
        </div>
      )}

      <WalkthroughMinimap />
    </div>
  );
};
