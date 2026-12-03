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
      sunIntensity: 0.42,
      ambIntensity: 0.22,
      hemiSky: '#1E3A8A',
      hemiGround: '#090D18',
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

      {/* Per-Room Warm Lights (respecting each room's light_on switch) */}
      {(lightingPreset === 'night' || lightingPreset === 'golden') &&
        model.floors.map((fl) =>
          fl.rooms.map((room) => {
            if (room.light_on === false) return null;
            const c = polygonCentroid(room.polygon);
            const lampY = isDollhouseView ? fl.elevation + 1.35 : fl.elevation + fl.height - 0.25;
            return (
              <group key={`light_${fl.id}_${room.id}`}>
                <pointLight
                  position={[c.x, lampY, c.z]}
                  color="#FFD394"
                  intensity={lightingPreset === 'night' ? 6.2 : 1.8}
                  distance={10.5}
                  decay={1.7}
                />
                {/* Subtle Warm Lamp Orb when active */}
                {(!isDollhouseView || fl.id === floor?.id) && (
                  <mesh position={[c.x, fl.elevation + (isDollhouseView ? 1.42 : fl.height - 0.12), c.z]}>
                    <sphereGeometry args={[0.1, 14, 14]} />
                    <meshBasicMaterial color="#FEF08A" />
                  </mesh>
                )}
              </group>
            );
          })
        )}
    </>
  );
};
