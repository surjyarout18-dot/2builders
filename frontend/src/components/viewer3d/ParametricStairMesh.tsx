import React, { useMemo } from 'react';
import { Stair } from '../../types/architectural';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

export const ParametricStairMesh: React.FC<{ stair: Stair }> = ({ stair }) => {
  const { selectedEntity, setSelectedEntity } = useFloorPlanStore();
  const isSelected = selectedEntity.type === 'stair' && selectedEntity.id === stair.id;

  const { steps, angleY, midX, midZ } = useMemo(() => {
    const dx = stair.end.x - stair.start.x;
    const dz = stair.end.z - stair.start.z;
    const len = Math.max(0.5, Math.hypot(dx, dz));
    const count = Math.max(4, stair.risers_count);
    const treadD = len / count;
    const riserH = stair.height / count;
    const list = Array.from({ length: count }, (_, i) => ({
      offsetZ: -len / 2 + treadD * (i + 0.5),
      y: riserH * (i + 0.5),
      treadD,
      riserH,
    }));
    return {
      steps: list,
      angleY: Math.atan2(dx, dz),
      midX: (stair.start.x + stair.end.x) / 2,
      midZ: (stair.start.z + stair.end.z) / 2,
    };
  }, [stair]);

  return (
    <group
      position={[midX, 0, midZ]}
      rotation={[0, angleY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        setSelectedEntity({ type: 'stair', id: stair.id });
      }}
    >
      {steps.map((s, idx) => (
        <mesh key={idx} position={[0, s.y, s.offsetZ]} castShadow receiveShadow>
          <boxGeometry args={[stair.width, s.riserH, s.treadD]} />
          <meshStandardMaterial color={isSelected ? '#00F0FF' : '#9C6B46'} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
};
