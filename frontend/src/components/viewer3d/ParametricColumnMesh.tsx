import React from 'react';
import { Column } from '../../types/architectural';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

export const ParametricColumnMesh: React.FC<{ column: Column; isDollhouse: boolean }> = ({
  column,
  isDollhouse,
}) => {
  const { selectedEntity, setSelectedEntity } = useFloorPlanStore();
  const isSelected = selectedEntity.type === 'column' && selectedEntity.id === column.id;
  const h = isDollhouse ? Math.min(1.35, column.height * 0.48) : column.height;

  return (
    <mesh
      position={[column.position.x, h / 2, column.position.z]}
      castShadow
      receiveShadow
      onClick={(e) => {
        e.stopPropagation();
        setSelectedEntity({ type: 'column', id: column.id });
      }}
    >
      {column.shape === 'round' ? (
        <cylinderGeometry args={[column.radius_or_size / 2, column.radius_or_size / 2, h, 24]} />
      ) : (
        <boxGeometry args={[column.radius_or_size, h, column.radius_or_size]} />
      )}
      <meshStandardMaterial color={isSelected ? '#00F0FF' : '#E2E8F0'} roughness={0.5} />
    </mesh>
  );
};
