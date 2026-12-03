import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Door, Wall } from '../../types/architectural';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

interface ParametricDoorMeshProps {
  door: Door;
  hostWall?: Wall;
  isDollhouse: boolean;
}

export const ParametricDoorMesh: React.FC<ParametricDoorMeshProps> = ({
  door,
  hostWall,
  isDollhouse,
}) => {
  const { selectedEntity, setSelectedEntity, tapNavigateTo, isFirstPerson } = useFloorPlanStore();
  const isSelected = selectedEntity.type === 'door' && selectedEntity.id === door.id;
  const leafRef = useRef<THREE.Group>(null);

  const angleY = useMemo(() => {
    if (!hostWall) return 0;
    return -Math.atan2(hostWall.end.z - hostWall.start.z, hostWall.end.x - hostWall.start.x);
  }, [hostWall]);

  const wallT = hostWall ? hostWall.thickness : 0.18;
  const maxH = hostWall && isDollhouse ? Math.min(1.45, hostWall.height * 0.52) : door.height;
  const frameColor = isSelected ? '#00F0FF' : '#334155';
  const leafColor = isSelected ? '#38BDF8' : door.material === 'walnut' ? '#5C3A21' : '#8D623C';
  const fullOpenAngle = door.swing_direction === 'left' ? 1.48 : -1.48;

  // Smoothly swing open when the human-robo or FPS walker approaches, and close behind them
  useFrame((_, delta) => {
    if (!leafRef.current) return;
    const { companionPos, companionEnabled, walkthroughPosition, isFirstPerson: fps } =
      useFloorPlanStore.getState();

    const dComp =
      companionEnabled && !fps
        ? Math.hypot(companionPos.x - door.position.x, companionPos.z - door.position.z)
        : Infinity;
    const dWalk = fps
      ? Math.hypot(walkthroughPosition.x - door.position.x, walkthroughPosition.z - door.position.z)
      : Infinity;

    const shouldOpen = Math.min(dComp, dWalk) < 1.65;
    const targetAngle = shouldOpen ? fullOpenAngle : 0;
    leafRef.current.rotation.y = THREE.MathUtils.lerp(
      leafRef.current.rotation.y,
      targetAngle,
      Math.min(1, delta * 7.5)
    );
  });

  return (
    <group
      position={[door.position.x, 0, door.position.z]}
      rotation={[0, angleY, 0]}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        setSelectedEntity({ type: 'door', id: door.id });
        if (isFirstPerson) {
          tapNavigateTo({ x: door.position.x, z: door.position.z }, false);
        }
      }}
    >
      {/* Left & Right Door Jambs */}
      <mesh position={[-door.width / 2 + 0.025, maxH / 2, 0]} castShadow>
        <boxGeometry args={[0.05, maxH, wallT + 0.02]} />
        <meshStandardMaterial color={frameColor} roughness={0.6} />
      </mesh>
      <mesh position={[door.width / 2 - 0.025, maxH / 2, 0]} castShadow>
        <boxGeometry args={[0.05, maxH, wallT + 0.02]} />
        <meshStandardMaterial color={frameColor} roughness={0.6} />
      </mesh>

      {/* Top Header */}
      {!isDollhouse && (
        <mesh position={[0, maxH - 0.025, 0]} castShadow>
          <boxGeometry args={[door.width, 0.05, wallT + 0.02]} />
          <meshStandardMaterial color={frameColor} roughness={0.6} />
        </mesh>
      )}

      {/* Hinged Door Leaf with automatic open/close animation */}
      <group ref={leafRef} position={[-door.width / 2 + 0.05, 0, 0]} rotation={[0, 0, 0]}>
        <mesh position={[(door.width - 0.1) / 2, maxH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[door.width - 0.1, maxH - 0.04, 0.045]} />
          <meshStandardMaterial color={leafColor} roughness={0.48} metalness={0.06} />
        </mesh>
        {/* Front & Back Lever Handles */}
        <mesh position={[door.width - 0.2, Math.min(1.0, maxH * 0.55), 0.036]} castShadow>
          <boxGeometry args={[0.1, 0.025, 0.04]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[door.width - 0.2, Math.min(1.0, maxH * 0.55), -0.036]} castShadow>
          <boxGeometry args={[0.1, 0.025, 0.04]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
};
