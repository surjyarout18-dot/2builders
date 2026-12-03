import React, { useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'framer-motion';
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

function gsapFlyCamera(
  camera: THREE.Camera,
  controls: any,
  pos: { x: number; y: number; z: number },
  target: { x: number; y: number; z: number },
  duration = 0.85
) {
  gsap.killTweensOf(camera.position);
  gsap.killTweensOf(controls.target);

  gsap.to(camera.position, {
    x: pos.x,
    y: pos.y,
    z: pos.z,
    duration,
    ease: 'power3.out',
  });
  gsap.to(controls.target, {
    x: target.x,
    y: target.y,
    z: target.z,
    duration,
    ease: 'power3.out',
    onUpdate: () => controls.update(),
  });
}

const CameraFlyController: React.FC<{
  controlsRef: React.MutableRefObject<any>;
  projectId: string;
  cameraPresetReq: { view: 'top' | 'iso' | 'front'; seq: number } | null;
}> = ({ controlsRef, projectId, cameraPresetReq }) => {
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

    gsapFlyCamera(
      camera,
      controlsRef.current,
      { x: cx + span * 0.78, y: fl.elevation + span * 0.72, z: cz + span * 0.85 },
      { x: cx, y: fl.elevation + 0.4, z: cz },
      0.95
    );
  }, [projectId]);

  useEffect(() => {
    if (!cameraPresetReq || !controlsRef.current) return;
    const fl = model.floors[activeFloorIndex] || model.floors[0];
    if (!fl) return;
    const pts = fl.walls.flatMap((w) => [w.start, w.end]);
    const minX = pts.length ? Math.min(...pts.map((p) => p.x)) : 0;
    const maxX = pts.length ? Math.max(...pts.map((p) => p.x)) : 10;
    const minZ = pts.length ? Math.min(...pts.map((p) => p.z)) : 0;
    const maxZ = pts.length ? Math.max(...pts.map((p) => p.z)) : 8;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const span = Math.max(8, maxX - minX, maxZ - minZ);

    const target = { x: cx, y: fl.elevation + 0.4, z: cz };
    const pos =
      cameraPresetReq.view === 'top'
        ? { x: cx, y: fl.elevation + span * 1.4, z: cz + 0.01 }
        : cameraPresetReq.view === 'front'
        ? { x: cx, y: fl.elevation + span * 0.35, z: cz + span * 1.25 }
        : { x: cx + span * 0.78, y: fl.elevation + span * 0.72, z: cz + span * 0.85 };

    gsapFlyCamera(camera, controlsRef.current, pos, target, 0.75);
  }, [cameraPresetReq]);

  useEffect(() => {
    if (!cameraTarget || !controlsRef.current) return;
    gsapFlyCamera(
      camera,
      controlsRef.current,
      { x: cameraTarget.posX, y: cameraTarget.posY, z: cameraTarget.posZ },
      { x: cameraTarget.x, y: cameraTarget.y, z: cameraTarget.z },
      0.85
    );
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
    isDragging3D,
    draggingFurnitureId3D,
    setDraggingFurniture3D,
    moveFurniturePosition,
  } = useFloorPlanStore();

  useEffect(() => {
    if (!draggingFurnitureId3D) return;
    const stopDrag = () => setDraggingFurniture3D(null);
    window.addEventListener('pointerup', stopDrag);
    return () => window.removeEventListener('pointerup', stopDrag);
  }, [draggingFurnitureId3D, setDraggingFurniture3D]);

  const controlsRef = useRef<any>(null);
  const [cameraPresetReq, setCameraPresetReq] = React.useState<{
    view: 'top' | 'iso' | 'front';
    seq: number;
  } | null>(null);

  const activeFloor = model.floors[activeFloorIndex] || model.floors[0];
  const visibleFloors = showAllFloors ? model.floors : activeFloor ? [activeFloor] : [];
  const topFloor = visibleFloors[visibleFloors.length - 1];

  const handleSetCameraView = (view: 'top' | 'iso' | 'front') => {
    setCameraPresetReq((prev) => ({ view, seq: (prev?.seq || 0) + 1 }));
  };

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#040711]">
      <ViewerControls onSetCameraView={handleSetCameraView} />

      <AnimatePresence>
        {pendingFurniture && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="absolute left-3 top-14 sm:top-4 z-30 flex items-center gap-2 rounded-xl border border-[#00F0FF]/50 bg-[#070A14]/92 px-3 py-1.5 text-xs text-[#F1F5F9] shadow-2xl backdrop-blur-xl"
          >
            <span>
              Tap room to place <strong className="text-[#00F0FF]">{pendingFurniture.name}</strong>
            </span>
            <button
              onClick={rotatePendingFurniture}
              className="flex items-center gap-1 rounded-lg bg-[#161F33] px-2 py-1 text-[11px] font-semibold text-[#00F0FF]"
            >
              <RotateCw className="h-3 w-3" /> Rotate
            </button>
            <button onClick={() => setPendingFurniture(null)} className="rounded-lg p-1 text-[#94A3B8] hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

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
              enabled={!isDragging3D}
              enableDamping
              dampingFactor={0.08}
              minDistance={2}
              maxDistance={90}
              maxPolarAngle={Math.PI / 2 - 0.03}
            />
            <CameraFlyController
              controlsRef={controlsRef}
              projectId={model.project_id}
              cameraPresetReq={cameraPresetReq}
            />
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

        {activeFloor && <HomeRobotAvatar elevation={activeFloor.elevation} />}

        {/* Full-floor pointer drag plane active only while repositioning 3D furniture */}
        {draggingFurnitureId3D && activeFloor && (
          <mesh
            position={[0, activeFloor.elevation + 0.02, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onPointerMove={(e) => {
              e.stopPropagation();
              moveFurniturePosition(draggingFurnitureId3D, { x: e.point.x, z: e.point.z });
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              setDraggingFurniture3D(null);
            }}
          >
            <planeGeometry args={[200, 200]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}

        {tapMarker && activeFloor && (
          <mesh position={[tapMarker.x, activeFloor.elevation + 0.03, tapMarker.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.18, 0.28, 32]} />
            <meshBasicMaterial color="#10B981" transparent opacity={0.85} />
          </mesh>
        )}

        {topFloor && <ParametricRoofMesh topFloor={topFloor} roof={model.building.roof} />}
      </Canvas>

      {activeFloor && activeFloor.rooms.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-2 sm:bottom-4 left-2 sm:left-4 z-20 flex max-w-[calc(100%-140px)] items-center gap-1.5 overflow-x-auto scrollbar-none rounded-xl border border-[#1F2942] bg-[#070A14]/90 p-1.5 backdrop-blur-xl shadow-2xl"
        >
          <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#64748B] shrink-0">
            Rooms
          </span>
          {activeFloor.rooms.map((r) => {
            const active = selectedEntity.type === 'room' && selectedEntity.id === r.id;
            const areaText =
              unitSystem === 'imperial' ? `${r.area_sqft.toFixed(0)} ft²` : `${r.area_sqm.toFixed(1)} m²`;
            return (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                key={r.id}
                onClick={() => navigateToRoom(r.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#00F0FF] text-[#070A14] font-bold'
                    : 'bg-[#111726] text-[#CBD5E1] hover:bg-[#1F2942] hover:text-white'
                }`}
              >
                <span>{r.name}</span>
                <span className={`font-mono text-[10px] ${active ? 'text-[#070A14]/80' : 'text-[#64748B]'}`}>
                  {areaText}
                </span>
              </motion.button>
            );
          })}
        </motion.div>
      )}

      {isFirstPerson && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-14 left-3 z-20 rounded-xl border border-[#00F0FF]/40 bg-[#070A14]/90 px-3 py-1.5 text-[11px] font-mono text-[#00F0FF] backdrop-blur-md"
        >
          WASD / Arrows to walk through doors · Drag mouse to look · Tap Map to auto-walk
        </motion.div>
      )}

      <WalkthroughMinimap />
    </div>
  );
};
