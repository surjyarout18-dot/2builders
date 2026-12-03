import React from 'react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { polygonCentroid } from '../../utils/geometrySolver';

export const LightingEnvironment: React.FC = () => {
  const { lightingPreset, model, activeFloorIndex } = useFloorPlanStore();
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
      bg: '#060A13',
      fog: '#060A13',
      sunPos: [-12, 20, -14] as [number, number, number],
      sunColor: '#60A5FA',
      sunIntensity: 0.35,
      ambIntensity: 0.25,
      hemiSky: '#1E3A8A',
      hemiGround: '#0F172A',
    },
  }[lightingPreset];

  return (
    <>
      <color attach="background" args={[config.bg]} />
      <fog attach="fog" args={[config.fog, 45, 110]} />
      <ambientLight intensity={config.ambIntensity} />
      <hemisphereLight args={[config.hemiSky, config.hemiGround, 0.55]} />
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

      {(lightingPreset === 'night' || lightingPreset === 'golden') &&
        floor?.rooms.map((room) => {
          const c = polygonCentroid(room.polygon);
          return (
            <pointLight
              key={`light_${room.id}`}
              position={[c.x, floor.elevation + floor.height - 0.35, c.z]}
              color="#FFD59A"
              intensity={lightingPreset === 'night' ? 4.5 : 1.4}
              distance={9.5}
              decay={1.8}
            />
          );
        })}
    </>
  );
};
