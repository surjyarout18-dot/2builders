import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Sky, Stars } from '@react-three/drei';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { polygonCentroid } from '../../utils/geometrySolver';

function createNightSkyDomeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#020617');
    grad.addColorStop(0.32, '#071329');
    grad.addColorStop(0.50, '#13274A');
    grad.addColorStop(0.56, '#1E375F');
    grad.addColorStop(0.65, '#111F33');
    grad.addColorStop(1.0, '#070E18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMoonSurfaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FEFCE8';
    ctx.fillRect(0, 0, 256, 256);
    const craters = [
      [68, 74, 24],
      [152, 92, 32],
      [112, 168, 28],
      [188, 162, 18],
      [76, 152, 14],
      [130, 52, 16],
    ];
    for (const [cx, cy, r] of craters) {
      ctx.fillStyle = 'rgba(180, 175, 155, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const LightingEnvironment: React.FC = () => {
  const { lightingPreset, model, activeFloorIndex, isDollhouseView, isRealisticMode } =
    useFloorPlanStore();
  const floor = model.floors[activeFloorIndex] || model.floors[0];

  const nightDomeTex = useMemo(() => createNightSkyDomeTexture(), []);
  const moonTex = useMemo(() => createMoonSurfaceTexture(), []);

  const config = {
    morning: {
      bg: '#8FBCE0',
      fog: '#9BC4E2',
      sunPos: [32, 18, 18] as [number, number, number],
      sunColor: '#FFE5B4',
      sunIntensity: 1.65,
      ambIntensity: 0.58,
      hemiSky: '#BAE6FD',
      hemiGround: '#2A402E',
    },
    day: {
      bg: '#B8D8F2',
      fog: '#CBE2F5',
      sunPos: [22, 34, 20] as [number, number, number],
      sunColor: '#FFFDF8',
      sunIntensity: 2.05,
      ambIntensity: 0.78,
      hemiSky: '#E0F2FE',
      hemiGround: '#37533B',
    },
    golden: {
      bg: '#4A2F42',
      fog: '#613946',
      sunPos: [-34, 7, 22] as [number, number, number],
      sunColor: '#FDBA74',
      sunIntensity: 1.8,
      ambIntensity: 0.48,
      hemiSky: '#FDBA74',
      hemiGround: '#221E29',
    },
    night: {
      bg: '#0D1C36',
      fog: '#10213D',
      sunPos: [34, 34, -42] as [number, number, number],
      sunColor: '#B8D4FF',
      sunIntensity: 0.65,
      ambIntensity: 0.36,
      hemiSky: '#3B64A6',
      hemiGround: '#0E1F18',
    },
  }[lightingPreset];

  return (
    <>
      <color attach="background" args={[isRealisticMode ? config.bg : lightingPreset === 'night' ? '#040711' : '#E2E8F0']} />
      <fog
        attach="fog"
        args={[
          isRealisticMode ? config.fog : lightingPreset === 'night' ? '#040711' : '#E2E8F0',
          isRealisticMode ? 48 : 55,
          isRealisticMode ? 128 : 130,
        ]}
      />
      <ambientLight intensity={config.ambIntensity} />
      <hemisphereLight args={[config.hemiSky, config.hemiGround, isRealisticMode ? 0.62 : 0.48]} />
      <directionalLight
        position={config.sunPos}
        intensity={config.sunIntensity}
        color={config.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-bias={-0.0004}
      />

      {/* Realistic Daytime / Sunrise / Golden Atmospheric Sky */}
      {isRealisticMode && lightingPreset !== 'night' && (
        <Sky
          distance={450000}
          sunPosition={config.sunPos}
          inclination={0.48}
          turbidity={lightingPreset === 'golden' ? 8.5 : 3.2}
          rayleigh={lightingPreset === 'golden' ? 2.6 : 0.9}
          mieCoefficient={0.005}
          mieDirectionalG={0.82}
        />
      )}

      {/* Real-World Night Sky: Twilight Atmospheric Horizon Dome + Stars + Cratered Moon + Horizon Hills */}
      {lightingPreset === 'night' && (
        <group>
          {isRealisticMode && (
            <>
              <mesh>
                <sphereGeometry args={[124, 32, 24]} />
                <meshBasicMaterial map={nightDomeTex} side={THREE.BackSide} depthWrite={false} fog={false} />
              </mesh>
              {/* Soft Distant Night Horizon Ridges */}
              <mesh position={[0, -0.5, 0]} rotation={[0, 0, 0]}>
                <cylinderGeometry args={[92, 95, 5.5, 48, 1, true]} />
                <meshBasicMaterial color="#0A172B" side={THREE.BackSide} transparent opacity={0.82} />
              </mesh>
            </>
          )}
          <Stars radius={92} depth={40} count={3400} factor={3.8} saturation={0.18} fade speed={0.35} />
          {/* Textured Luminous Full Moon */}
          <mesh position={[34, 34, -44]}>
            <sphereGeometry args={[2.5, 32, 32]} />
            <meshBasicMaterial map={moonTex} color="#FEF9C3" fog={false} />
          </mesh>
          {/* Inner & Outer Lunar Coronas */}
          <mesh position={[34, 34, -44]}>
            <sphereGeometry args={[3.5, 24, 24]} />
            <meshBasicMaterial color="#BFDBFE" transparent opacity={0.22} depthWrite={false} fog={false} />
          </mesh>
          <mesh position={[34, 34, -44]}>
            <sphereGeometry args={[5.4, 24, 24]} />
            <meshBasicMaterial color="#60A5FA" transparent opacity={0.09} depthWrite={false} fog={false} />
          </mesh>
        </group>
      )}

      {/* Realistic Architectural Ceiling Light Fixtures + Per-Room Warm Illumination */}
      {model.floors.map((fl) =>
        fl.rooms.map((room) => {
          const isOn = room.light_on !== false;
          const c = polygonCentroid(room.polygon);
          const mountY = isDollhouseView ? fl.elevation + 1.46 : fl.elevation + fl.height - 0.04;
          const bulbY = mountY - 0.045;
          const pointIntensity = !isOn
            ? 0
            : lightingPreset === 'night'
            ? 7.8
            : lightingPreset === 'golden'
            ? 3.4
            : lightingPreset === 'morning'
            ? 1.8
            : 1.1;

          const showFixture = !isDollhouseView || fl.id === floor?.id;

          return (
            <group key={`light_${fl.id}_${room.id}`}>
              {isOn && (
                <pointLight
                  position={[c.x, Math.max(fl.elevation + 0.6, bulbY - 0.16), c.z]}
                  color="#FFE0A3"
                  intensity={pointIntensity}
                  distance={12}
                  decay={1.6}
                />
              )}

              {showFixture && (
                <group
                  position={[c.x, mountY, c.z]}
                  onClick={(e) => {
                    if (e.delta > 6) return;
                    e.stopPropagation();
                    useFloorPlanStore.getState().toggleRoomLight(room.id);
                  }}
                >
                  {/* Satin Champagne / Ivory Trim Ring (clean from above & below) */}
                  <mesh position={[0, 0, 0]}>
                    <cylinderGeometry args={[0.25, 0.27, 0.028, 32]} />
                    <meshStandardMaterial
                      color={isOn ? '#FEF9C3' : '#CBD5E1'}
                      emissive={isOn ? '#FDE68A' : '#000000'}
                      emissiveIntensity={isOn ? 0.35 : 0}
                      metalness={0.45}
                      roughness={0.32}
                    />
                  </mesh>

                  {/* Flush Brushed Brass Inner Collar */}
                  <mesh position={[0, -0.016, 0]}>
                    <cylinderGeometry args={[0.22, 0.23, 0.014, 32]} />
                    <meshStandardMaterial color="#D97706" metalness={0.8} roughness={0.28} />
                  </mesh>

                  {/* Frosted Acrylic Warm Diffuser Panel */}
                  <mesh position={[0, -0.032, 0]}>
                    <cylinderGeometry args={[0.215, 0.205, 0.024, 32]} />
                    <meshStandardMaterial
                      color={isOn ? '#FFFBEB' : '#94A3B8'}
                      emissive={isOn ? '#FCD34D' : '#000000'}
                      emissiveIntensity={isOn ? 1.85 : 0}
                      roughness={0.22}
                    />
                  </mesh>

                  {/* Center Chrome Finial Cap */}
                  <mesh position={[0, -0.048, 0]}>
                    <cylinderGeometry args={[0.032, 0.032, 0.018, 16]} />
                    <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.18} />
                  </mesh>

                  {/* Soft Downward Light Beam Cone at Night / Evening */}
                  {isOn && (lightingPreset === 'night' || lightingPreset === 'golden') && !isDollhouseView && (
                    <mesh position={[0, -0.82, 0]}>
                      <coneGeometry args={[1.05, 1.5, 24, 1, true]} />
                      <meshBasicMaterial
                        color="#FDE68A"
                        transparent
                        opacity={lightingPreset === 'night' ? 0.055 : 0.025}
                        depthWrite={false}
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                  )}
                </group>
              )}
            </group>
          );
        })
      )}
    </>
  );
};
