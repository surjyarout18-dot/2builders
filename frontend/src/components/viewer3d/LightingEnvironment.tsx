import React from 'react';
import { Stars } from '@react-three/drei';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { polygonCentroid } from '../../utils/geometrySolver';

export const LightingEnvironment: React.FC = () => {
  const { lightingPreset, model, activeFloorIndex, isDollhouseView } = useFloorPlanStore();
  const floor = model.floors[activeFloorIndex] || model.floors[0];

  const config = {
    morning: {
      bg: '#162136',
      fog: '#162136',
      sunPos: [22, 18, 12] as [number, number, number],
      sunColor: '#FFE5B4',
      sunIntensity: 1.5,
      ambIntensity: 0.6,
      hemiSky: '#BAE6FD',
      hemiGround: '#334155',
    },
    day: {
      bg: '#E2E8F0',
      fog: '#E2E8F0',
      sunPos: [18, 28, 18] as [number, number, number],
      sunColor: '#FFFDF8',
      sunIntensity: 1.9,
      ambIntensity: 0.85,
      hemiSky: '#FFFFFF',
      hemiGround: '#94A3B8',
    },
    golden: {
      bg: '#1A1320',
      fog: '#1A1320',
      sunPos: [-24, 10, 18] as [number, number, number],
      sunColor: '#FDBA74',
      sunIntensity: 1.7,
      ambIntensity: 0.5,
      hemiSky: '#FDBA74',
      hemiGround: '#1E293B',
    },
    night: {
      bg: '#040711',
      fog: '#040711',
      sunPos: [24, 28, -24] as [number, number, number],
      sunColor: '#93C5FD',
      sunIntensity: 0.55,
      ambIntensity: 0.38,
      hemiSky: '#3B82F6',
      hemiGround: '#1E293B',
    },
  }[lightingPreset];

  return (
    <>
      <color attach="background" args={[config.bg]} />
      <fog attach="fog" args={[config.fog, 55, 130]} />
      <ambientLight intensity={config.ambIntensity} />
      <hemisphereLight args={[config.hemiSky, config.hemiGround, 0.5]} />
      <directionalLight
        position={config.sunPos}
        intensity={config.sunIntensity}
        color={config.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-bias={-0.0004}
      />

      {/* Starry Night Sky + Glowing Moon */}
      {lightingPreset === 'night' && (
        <group>
          <Stars radius={85} depth={45} count={2800} factor={3.6} saturation={0.15} fade speed={0.4} />
          {/* Moon Sphere */}
          <mesh position={[28, 32, -34]}>
            <sphereGeometry args={[2.3, 32, 32]} />
            <meshBasicMaterial color="#FEF9C3" />
          </mesh>
          {/* Soft Moon Halo */}
          <mesh position={[28, 32, -34]}>
            <sphereGeometry args={[3.1, 24, 24]} />
            <meshBasicMaterial color="#93C5FD" transparent opacity={0.16} />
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
            ? 7.2
            : lightingPreset === 'golden'
            ? 3.2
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
                  distance={11.5}
                  decay={1.65}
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
                  {/* Champagne / Satin Ivory Recessed Mounting Trim Ring */}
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

                  {/* Warm Brushed Brass Inner Collar */}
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
                        side={2}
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
