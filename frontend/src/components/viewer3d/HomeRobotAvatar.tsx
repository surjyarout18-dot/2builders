import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { polygonCentroid } from '../../utils/geometrySolver';

export const HomeRobotAvatar: React.FC<{ elevation: number }> = ({ elevation }) => {
  const {
    model,
    activeFloorIndex,
    companionEnabled,
    companionAutoExplore,
    companionPos,
    companionPath,
    setCompanionPos,
    shiftCompanionWaypoint,
    tapNavigateTo,
    isFirstPerson,
  } = useFloorPlanStore();

  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const posRef = useRef<{ x: number; z: number }>({ x: companionPos.x, z: companionPos.z });
  const headingRef = useRef<number>(0);
  const idleTimerRef = useRef<number>(0);
  const walkPhaseRef = useRef<number>(0);

  useEffect(() => {
    posRef.current = { x: companionPos.x, z: companionPos.z };
    if (groupRef.current) {
      groupRef.current.position.set(companionPos.x, elevation, companionPos.z);
    }
  }, [model.project_id, activeFloorIndex]);

  useFrame((state, delta) => {
    if (!companionEnabled || !groupRef.current) return;
    const dt = Math.min(0.05, delta);
    const fl = model.floors[activeFloorIndex] || model.floors[0];
    let isMoving = false;

    if (companionPath.length > 0) {
      idleTimerRef.current = 0;
      const target = companionPath[0];
      const dx = target.x - posRef.current.x;
      const dz = target.z - posRef.current.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.14) {
        shiftCompanionWaypoint();
      } else {
        isMoving = true;
        const speed = 1.9;
        const step = Math.min(dist, speed * dt);
        posRef.current.x += (dx / dist) * step;
        posRef.current.z += (dz / dist) * step;
        setCompanionPos({ x: posRef.current.x, z: posRef.current.z });

        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - headingRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        headingRef.current += diff * Math.min(1, dt * 8);
      }
    } else if (companionAutoExplore && !isFirstPerson && fl && fl.rooms.length > 1) {
      idleTimerRef.current += dt;
      if (idleTimerRef.current > 4.5) {
        idleTimerRef.current = 0;
        const randomRoom = fl.rooms[Math.floor(Math.random() * fl.rooms.length)];
        if (randomRoom && randomRoom.polygon.length >= 3) {
          tapNavigateTo(polygonCentroid(randomRoom.polygon), false);
        }
      }
    }

    const t = state.clock.getElapsedTime();
    if (isMoving) {
      walkPhaseRef.current += dt * 9.5;
    } else {
      walkPhaseRef.current = THREE.MathUtils.lerp(walkPhaseRef.current, 0, 0.1);
    }

    const swing = isMoving ? Math.sin(walkPhaseRef.current) * 0.55 : 0;
    const bob = isMoving ? Math.abs(Math.cos(walkPhaseRef.current)) * 0.035 : Math.sin(t * 2.2) * 0.01;

    groupRef.current.position.set(posRef.current.x, elevation + bob, posRef.current.z);
    groupRef.current.rotation.y = headingRef.current;

    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.8;
    if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.8;
    if (headRef.current) headRef.current.rotation.y = isMoving ? 0 : Math.sin(t * 0.9) * 0.25;
  });

  if (!companionEnabled || isFirstPerson) return null;

  return (
    <group ref={groupRef} position={[companionPos.x, elevation, companionPos.z]}>
      {/* Soft Floor Presence Ring */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.24, 0.34, 32]} />
        <meshBasicMaterial color="#00F0FF" transparent opacity={0.65} />
      </mesh>

      {/* Left Leg */}
      <group ref={leftLegRef} position={[-0.1, 0.72, 0]}>
        <mesh position={[0, -0.34, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.52, 8, 16]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, -0.66, 0.04]} castShadow>
          <boxGeometry args={[0.11, 0.09, 0.2]} />
          <meshStandardMaterial color="#0F172A" roughness={0.6} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.1, 0.72, 0]}>
        <mesh position={[0, -0.34, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.52, 8, 16]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, -0.66, 0.04]} castShadow>
          <boxGeometry args={[0.11, 0.09, 0.2]} />
          <meshStandardMaterial color="#0F172A" roughness={0.6} />
        </mesh>
      </group>

      {/* Articulated Torso Chassis */}
      <mesh position={[0, 1.04, 0]} castShadow>
        <capsuleGeometry args={[0.17, 0.36, 12, 20]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.28} metalness={0.25} />
      </mesh>
      {/* Chest Core Indicator */}
      <mesh position={[0, 1.1, 0.165]}>
        <cylinderGeometry args={[0.045, 0.045, 0.02, 20]} />
        <meshStandardMaterial color="#00F0FF" emissive="#00F0FF" emissiveIntensity={1.2} />
      </mesh>

      {/* Left Arm */}
      <group ref={leftArmRef} position={[-0.24, 1.24, 0]}>
        <mesh position={[0, -0.24, 0]} castShadow>
          <capsuleGeometry args={[0.048, 0.38, 8, 14]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.35} metalness={0.3} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group ref={rightArmRef} position={[0.24, 1.24, 0]}>
        <mesh position={[0, -0.24, 0]} castShadow>
          <capsuleGeometry args={[0.048, 0.38, 8, 14]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.35} metalness={0.3} />
        </mesh>
      </group>

      {/* Friendly Humanoid Robo Head + Visor */}
      <group ref={headRef} position={[0, 1.5, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.145, 24, 24]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.22} metalness={0.2} />
        </mesh>
        {/* Dark Visor */}
        <mesh position={[0, 0.01, 0.105]}>
          <boxGeometry args={[0.2, 0.085, 0.07]} />
          <meshStandardMaterial color="#0F172A" roughness={0.1} metalness={0.8} />
        </mesh>
        {/* Glowing Eyes */}
        <mesh position={[-0.048, 0.015, 0.142]}>
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshStandardMaterial color="#00F0FF" emissive="#00F0FF" emissiveIntensity={1.8} />
        </mesh>
        <mesh position={[0.048, 0.015, 0.142]}>
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshStandardMaterial color="#00F0FF" emissive="#00F0FF" emissiveIntensity={1.8} />
        </mesh>
      </group>

      {/* Subtle Label */}
      <Html position={[0, 1.85, 0]} center distanceFactor={12} zIndexRange={[5, 0]}>
        <div className="pointer-events-none rounded-full border border-[#00F0FF]/40 bg-[#070A14]/80 px-2 py-0.5 font-mono text-[9px] font-semibold text-[#00F0FF] whitespace-nowrap">
          Home Robo
        </div>
      </Html>
    </group>
  );
};
