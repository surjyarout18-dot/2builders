import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Floor, Site } from '../../types/architectural';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

function makeLawnTexture(isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isNight ? '#13281B' : '#2E5633';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle =
        i % 2 === 0
          ? isNight
            ? 'rgba(34, 84, 52, 0.35)'
            : 'rgba(74, 128, 78, 0.32)'
          : isNight
          ? 'rgba(8, 20, 14, 0.38)'
          : 'rgba(28, 58, 32, 0.28)';
      ctx.fillRect((i * 41) % 256, (i * 67) % 256, 4, 8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const GardenTree: React.FC<{ x: number; z: number; scale?: number; isNight: boolean }> = ({
  x,
  z,
  scale = 1,
  isNight,
}) => (
  <group position={[x, -0.15, z]} scale={[scale, scale, scale]}>
    {/* Trunk */}
    <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.12, 0.19, 1.9, 10]} />
      <meshStandardMaterial color="#5C3D28" roughness={0.9} />
    </mesh>
    {/* Layered Foliage Crown */}
    <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.92, 1]} />
      <meshStandardMaterial color={isNight ? '#163622' : '#2D6A3E'} roughness={0.85} />
    </mesh>
    <mesh position={[0.45, 1.95, 0.25]} castShadow>
      <dodecahedronGeometry args={[0.62, 1]} />
      <meshStandardMaterial color={isNight ? '#1B4029' : '#377A4A'} roughness={0.85} />
    </mesh>
    <mesh position={[-0.42, 2.0, -0.25]} castShadow>
      <dodecahedronGeometry args={[0.58, 1]} />
      <meshStandardMaterial color={isNight ? '#132F1D' : '#255B34'} roughness={0.85} />
    </mesh>
  </group>
);

const GardenBollard: React.FC<{ x: number; z: number; lit: boolean }> = ({ x, z, lit }) => (
  <group position={[x, -0.15, z]}>
    <mesh position={[0, 0.26, 0]} castShadow>
      <cylinderGeometry args={[0.045, 0.055, 0.52, 12]} />
      <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.55, 0]}>
      <cylinderGeometry args={[0.052, 0.052, 0.1, 12]} />
      <meshStandardMaterial
        color={lit ? '#FEF3C7' : '#94A3B8'}
        emissive={lit ? '#FBBF24' : '#000000'}
        emissiveIntensity={lit ? 2.2 : 0}
      />
    </mesh>
  </group>
);

export const SiteGroundMesh: React.FC<{ site: Site; groundFloor?: Floor }> = ({ site, groundFloor }) => {
  const { isRealisticMode, lightingPreset } = useFloorPlanStore();
  const isNight = lightingPreset === 'night';
  const isEveningOrNight = isNight || lightingPreset === 'golden';

  const { center, footprint, frontDoorPt, minX, maxX, minZ, maxZ } = useMemo(() => {
    const pts = groundFloor?.walls.flatMap((w) => [w.start, w.end]) || [];
    if (pts.length === 0) {
      return {
        center: { x: 5, z: 4 },
        footprint: { cx: 5, cz: 4, w: 10.6, d: 8.6 },
        frontDoorPt: { x: 5, z: 8.2 },
        minX: 0,
        maxX: 10,
        minZ: 0,
        maxZ: 8,
      };
    }
    const mnX = Math.min(...pts.map((p) => p.x));
    const mxX = Math.max(...pts.map((p) => p.x));
    const mnZ = Math.min(...pts.map((p) => p.z));
    const mxZ = Math.max(...pts.map((p) => p.z));
    const cx = (mnX + mxX) / 2;
    const cz = (mnZ + mxZ) / 2;
    const frontDoor =
      groundFloor?.doors.reduce((best, d) => (!best || d.position.z > best.position.z ? d : best), groundFloor.doors[0]) ||
      null;
    return {
      center: { x: cx, z: cz },
      footprint: { cx, cz, w: mxX - mnX + 0.85, d: mxZ - mnZ + 0.85 },
      frontDoorPt: frontDoor ? frontDoor.position : { x: cx, z: mxZ },
      minX: mnX,
      maxX: mxX,
      minZ: mnZ,
      maxZ: mxZ,
    };
  }, [groundFloor]);

  const lawnTex = useMemo(() => makeLawnTexture(isNight), [isNight]);

  const plotW = Math.max(site.plot_width, footprint.w + 9);
  const plotD = Math.max(site.plot_depth, footprint.d + 9);
  const plotLeft = center.x - plotW / 2;
  const plotRight = center.x + plotW / 2;
  const plotBack = center.z - plotD / 2;
  const plotFront = center.z + plotD / 2;

  return (
    <group>
      {/* Architectural Foundation Plinth under house footprint */}
      <mesh position={[footprint.cx, -0.075, footprint.cz]} receiveShadow>
        <boxGeometry args={[footprint.w, 0.15, footprint.d]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>

      {!isRealisticMode ? (
        <>
          {site.has_garden && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[center.x, -0.155, center.z]} receiveShadow>
              <planeGeometry args={[plotW, plotD]} />
              <meshStandardMaterial color="#243E2D" roughness={0.95} />
            </mesh>
          )}
          <gridHelper
            args={[Math.max(40, Math.ceil(Math.max(plotW, plotD) * 1.4)), 48, '#334155', '#1E293B']}
            position={[center.x, -0.16, center.z]}
          />
        </>
      ) : (
        <group>
          {/* Wide Horizon Terrain Ground (blends cleanly with sky/horizon fog) */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[center.x, -0.19, center.z]} receiveShadow>
            <planeGeometry args={[240, 240]} />
            <meshStandardMaterial
              color={isNight ? '#0B1A13' : lightingPreset === 'golden' ? '#2B4024' : '#254A2B'}
              roughness={0.98}
            />
          </mesh>

          {/* Landscaped Textured Home Lawn Lot */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[center.x, -0.155, center.z]} receiveShadow>
            <planeGeometry args={[plotW, plotD]} />
            <meshStandardMaterial map={lawnTex} roughness={0.92} />
          </mesh>

          {/* Stone Paver Walkway to Front Door */}
          <mesh
            position={[frontDoorPt.x, -0.142, (maxZ + plotFront) / 2]}
            receiveShadow
          >
            <boxGeometry args={[1.45, 0.03, Math.max(2.0, plotFront - maxZ + 0.6)]} />
            <meshStandardMaterial color={isNight ? '#475569' : '#CBD5E1'} roughness={0.82} />
          </mesh>

          {/* Concrete Driveway Apron */}
          {site.has_driveway && (
            <mesh
              position={[plotLeft + 2.3, -0.142, (maxZ + plotFront) / 2 + 0.35]}
              receiveShadow
            >
              <boxGeometry args={[3.2, 0.03, Math.max(2.4, plotFront - maxZ + 1.0)]} />
              <meshStandardMaterial color={isNight ? '#334155' : '#94A3B8'} roughness={0.86} />
            </mesh>
          )}

          {/* Neighborhood Asphalt Street & Concrete Curb */}
          <mesh position={[center.x, -0.17, plotFront + 3.0]} receiveShadow>
            <boxGeometry args={[120, 0.04, 5.2]} />
            <meshStandardMaterial color={isNight ? '#111827' : '#1F2937'} roughness={0.92} />
          </mesh>
          <mesh position={[center.x, -0.138, plotFront + 0.25]} receiveShadow>
            <boxGeometry args={[plotW + 8, 0.05, 0.55]} />
            <meshStandardMaterial color={isNight ? '#475569' : '#CBD5E1'} roughness={0.8} />
          </mesh>

          {/* Modern Perimeter Compound Walls */}
          {site.has_boundary_wall && (
            <group>
              <mesh position={[plotLeft, 0.42, center.z]} castShadow receiveShadow>
                <boxGeometry args={[0.18, 1.15, plotD]} />
                <meshStandardMaterial color={isNight ? '#334155' : '#D6D3CD'} roughness={0.85} />
              </mesh>
              <mesh position={[plotRight, 0.42, center.z]} castShadow receiveShadow>
                <boxGeometry args={[0.18, 1.15, plotD]} />
                <meshStandardMaterial color={isNight ? '#334155' : '#D6D3CD'} roughness={0.85} />
              </mesh>
              <mesh position={[center.x, 0.42, plotBack]} castShadow receiveShadow>
                <boxGeometry args={[plotW, 1.15, 0.18]} />
                <meshStandardMaterial color={isNight ? '#334155' : '#D6D3CD'} roughness={0.85} />
              </mesh>
            </group>
          )}

          {/* Architectural Garden Trees */}
          <GardenTree x={minX - 2.2} z={minZ - 1.6} scale={1.15} isNight={isNight} />
          <GardenTree x={maxX + 2.3} z={minZ - 1.3} scale={0.95} isNight={isNight} />
          <GardenTree x={maxX + 2.2} z={maxZ + 1.8} scale={1.08} isNight={isNight} />
          <GardenTree x={minX - 2.4} z={center.z} scale={0.88} isNight={isNight} />

          {/* Walkway Warm Bollard Lights + Front Porch Illumination */}
          <GardenBollard x={frontDoorPt.x - 0.85} z={maxZ + 1.1} lit={isEveningOrNight} />
          <GardenBollard x={frontDoorPt.x + 0.85} z={maxZ + 1.1} lit={isEveningOrNight} />
          <GardenBollard x={frontDoorPt.x - 0.85} z={maxZ + 2.8} lit={isEveningOrNight} />
          <GardenBollard x={frontDoorPt.x + 0.85} z={maxZ + 2.8} lit={isEveningOrNight} />

          {isEveningOrNight && (
            <pointLight
              position={[frontDoorPt.x, 2.0, maxZ + 1.35]}
              color="#FDE68A"
              intensity={isNight ? 3.2 : 1.5}
              distance={8.5}
              decay={1.7}
            />
          )}
        </group>
      )}
    </group>
  );
};
