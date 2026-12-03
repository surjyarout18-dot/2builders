import React, { useMemo } from 'react';
import { WindowItem, Wall } from '../../types/architectural';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

interface ParametricWindowMeshProps {
  win: WindowItem;
  hostWall?: Wall;
  isDollhouse: boolean;
}

export const ParametricWindowMesh: React.FC<ParametricWindowMeshProps> = ({
  win,
  hostWall,
  isDollhouse,
}) => {
  const { selectedEntity, setSelectedEntity, lightingPreset, isRealisticMode } = useFloorPlanStore();
  const isSelected = selectedEntity.type === 'window' && selectedEntity.id === win.id;
  const warmNightGlow = isRealisticMode && (lightingPreset === 'night' || lightingPreset === 'golden');

  const angleY = useMemo(() => {
    if (!hostWall) return 0;
    return -Math.atan2(hostWall.end.z - hostWall.start.z, hostWall.end.x - hostWall.start.x);
  }, [hostWall]);

  const wallT = hostWall ? hostWall.thickness : 0.2;
  const maxWallH = hostWall && isDollhouse ? Math.min(1.35, hostWall.height * 0.48) : (hostWall?.height ?? 2.8);
  const topY = Math.min(maxWallH, win.sill_height + win.height);
  const visibleH = topY - win.sill_height;
  if (visibleH <= 0.08) return null;

  const centerY = win.sill_height + visibleH / 2;
  const frameColor = isSelected ? '#00F0FF' : win.frame_color || '#1E293B';

  return (
    <group
      position={[win.position.x, 0, win.position.z]}
      rotation={[0, angleY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        setSelectedEntity({ type: 'window', id: win.id });
      }}
    >
      {/* Window Sill */}
      <mesh position={[0, win.sill_height + 0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[win.width + 0.08, 0.04, wallT + 0.06]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.4} />
      </mesh>

      {/* Side Frames */}
      <mesh position={[-win.width / 2 + 0.025, centerY, 0]} castShadow>
        <boxGeometry args={[0.05, visibleH, wallT + 0.01]} />
        <meshStandardMaterial color={frameColor} metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[win.width / 2 - 0.025, centerY, 0]} castShadow>
        <boxGeometry args={[0.05, visibleH, wallT + 0.01]} />
        <meshStandardMaterial color={frameColor} metalness={0.5} roughness={0.35} />
      </mesh>

      {/* Center Mullion */}
      {win.width >= 1.1 && (
        <mesh position={[0, centerY, 0]} castShadow>
          <boxGeometry args={[0.035, visibleH, wallT * 0.6]} />
          <meshStandardMaterial color={frameColor} metalness={0.5} roughness={0.35} />
        </mesh>
      )}

      {/* Top Frame */}
      {!isDollhouse && (
        <mesh position={[0, topY - 0.025, 0]} castShadow>
          <boxGeometry args={[win.width, 0.05, wallT + 0.01]} />
          <meshStandardMaterial color={frameColor} metalness={0.5} roughness={0.35} />
        </mesh>
      )}

      {/* Architectural Glass Pane */}
      <mesh position={[0, centerY, 0]}>
        <boxGeometry args={[win.width - 0.08, visibleH - 0.06, 0.02]} />
        <meshPhysicalMaterial
          color={warmNightGlow ? '#FEF3C7' : '#93C5FD'}
          emissive={warmNightGlow ? '#FBBF24' : '#000000'}
          emissiveIntensity={warmNightGlow ? (lightingPreset === 'night' ? 0.34 : 0.16) : 0}
          transparent
          opacity={warmNightGlow ? 0.52 : 0.36}
          roughness={0.08}
          metalness={0.15}
          reflectivity={0.9}
        />
      </mesh>
    </group>
  );
};
