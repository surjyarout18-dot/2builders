import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { findWalkablePath, isBlockedByWalls, polygonCentroid } from '../../utils/geometrySolver';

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
    clearCompanionPath,
    tapNavigateTo,
    isFirstPerson,
  } = useFloorPlanStore();

  const groupRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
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

    if (companionPath.length > 0 && fl) {
      idleTimerRef.current = 0;
      const target = companionPath[0];
      const dx = target.x - posRef.current.x;
      const dz = target.z - posRef.current.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.14) {
        shiftCompanionWaypoint();
      } else {
        const speed = 1.35;
        const step = Math.min(dist, speed * dt);
        const nx = posRef.current.x + (dx / dist) * step;
        const nz = posRef.current.z + (dz / dist) * step;

        // Strictly never walk through walls; only pass through doorways
        if (!isBlockedByWalls(nx, nz, fl.walls, fl.doors, 0.22)) {
          isMoving = true;
          posRef.current.x = nx;
          posRef.current.z = nz;
          setCompanionPos({ x: posRef.current.x, z: posRef.current.z });

          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - headingRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          headingRef.current += diff * Math.min(1, dt * 8);
        } else {
          // Stop cleanly instead of clipping through a wall
          clearCompanionPath();
        }
      }
    } else if (companionAutoExplore && !isFirstPerson && fl && fl.rooms.length > 1) {
      idleTimerRef.current += dt;
      if (idleTimerRef.current > 4.8) {
        idleTimerRef.current = 0;
        const candidates = fl.rooms.filter((r) => r.polygon.length >= 3);
        if (candidates.length > 0) {
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          const dest = polygonCentroid(pick.polygon);
          const route = findWalkablePath(posRef.current, dest, fl.walls, fl.doors, fl.rooms);
          if (route.length > 0) {
            tapNavigateTo(dest, false);
          }
        }
      }
    }

    const t = state.clock.getElapsedTime();
    if (isMoving) {
      walkPhaseRef.current += dt * 7.6;
    } else {
      walkPhaseRef.current = THREE.MathUtils.lerp(walkPhaseRef.current, 0, Math.min(1, dt * 6));
    }

    const phase = walkPhaseRef.current;
    const swing = isMoving ? Math.sin(phase) * 0.48 : 0;
    const bob = isMoving ? Math.abs(Math.cos(phase)) * 0.028 : Math.sin(t * 1.9) * 0.008;

    groupRef.current.position.set(posRef.current.x, elevation + bob, posRef.current.z);
    groupRef.current.rotation.y = headingRef.current;

    if (torsoRef.current) {
      torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, isMoving ? 0.05 : 0, Math.min(1, dt * 8));
      torsoRef.current.rotation.y = isMoving ? Math.sin(phase) * 0.07 : Math.sin(t * 0.7) * 0.03;
    }
    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    if (leftKneeRef.current) leftKneeRef.current.rotation.x = isMoving ? Math.max(0, -Math.cos(phase)) * 0.42 : 0;
    if (rightKneeRef.current) rightKneeRef.current.rotation.x = isMoving ? Math.max(0, Math.cos(phase)) * 0.42 : 0;
    if (leftArmRef.current) leftArmRef.current.rotation.x = isMoving ? -swing * 0.72 : Math.sin(t * 1.5) * 0.03;
    if (rightArmRef.current) rightArmRef.current.rotation.x = isMoving ? swing * 0.72 : -Math.sin(t * 1.5) * 0.03;
    if (headRef.current) {
      headRef.current.rotation.y = isMoving ? Math.sin(phase * 0.5) * 0.06 : Math.sin(t * 0.85) * 0.28;
      headRef.current.rotation.x = isMoving ? 0.03 : Math.sin(t * 1.1) * 0.04;
    }
  });

  if (!companionEnabled || isFirstPerson) return null;

  return (
    <group ref={groupRef} position={[companionPos.x, elevation, companionPos.z]}>
      {/* Soft Floor Presence Ring */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.22, 0.31, 32]} />
        <meshBasicMaterial color="#00F0FF" transparent opacity={0.5} />
      </mesh>

      {/* Articulated Left Leg + Knee */}
      <group ref={leftLegRef} position={[-0.095, 0.8, 0]}>
        <mesh position={[0, -0.19, 0]} castShadow>
          <capsuleGeometry args={[0.06, 0.28, 8, 14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.65} />
        </mesh>
        <group ref={leftKneeRef} position={[0, -0.38, 0]}>
          <mesh position={[0, -0.19, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.28, 8, 14]} />
            <meshStandardMaterial color="#1E293B" roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.38, 0.035]} castShadow>
            <boxGeometry args={[0.1, 0.07, 0.19]} />
            <meshStandardMaterial color="#0F172A" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* Articulated Right Leg + Knee */}
      <group ref={rightLegRef} position={[0.095, 0.8, 0]}>
        <mesh position={[0, -0.19, 0]} castShadow>
          <capsuleGeometry args={[0.06, 0.28, 8, 14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.65} />
        </mesh>
        <group ref={rightKneeRef} position={[0, -0.38, 0]}>
          <mesh position={[0, -0.19, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.28, 8, 14]} />
            <meshStandardMaterial color="#1E293B" roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.38, 0.035]} castShadow>
            <boxGeometry args={[0.1, 0.07, 0.19]} />
            <meshStandardMaterial color="#0F172A" roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* Upper Body Group (Torso + Arms + Head) */}
      <group ref={torsoRef} position={[0, 0.82, 0]}>
        {/* Jacket / Tailored Torso */}
        <mesh position={[0, 0.28, 0]} castShadow>
          <capsuleGeometry args={[0.16, 0.34, 12, 20]} />
          <meshStandardMaterial color="#334155" roughness={0.48} metalness={0.12} />
        </mesh>
        {/* Inner Shirt V-Neck Accent */}
        <mesh position={[0, 0.39, 0.125]}>
          <boxGeometry args={[0.12, 0.22, 0.04]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
        </mesh>
        {/* Subtle Smart Home Pin */}
        <mesh position={[0.075, 0.39, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.015, 16]} />
          <meshStandardMaterial color="#00F0FF" emissive="#00F0FF" emissiveIntensity={1.2} />
        </mesh>

        {/* Left Arm + Hand */}
        <group ref={leftArmRef} position={[-0.22, 0.45, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.34, 8, 14]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.44, 0]} castShadow>
            <sphereGeometry args={[0.042, 12, 12]} />
            <meshStandardMaterial color="#E2B49A" roughness={0.65} />
          </mesh>
        </group>

        {/* Right Arm + Hand */}
        <group ref={rightArmRef} position={[0.22, 0.45, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.34, 8, 14]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.44, 0]} castShadow>
            <sphereGeometry args={[0.042, 12, 12]} />
            <meshStandardMaterial color="#E2B49A" roughness={0.65} />
          </mesh>
        </group>

        {/* Neck */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.058, 0.09, 14]} />
          <meshStandardMaterial color="#E2B49A" roughness={0.65} />
        </mesh>

        {/* Human Head + Hair + Friendly Eyes */}
        <group ref={headRef} position={[0, 0.71, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.125, 24, 24]} />
            <meshStandardMaterial color="#E8BEAC" roughness={0.62} metalness={0.04} />
          </mesh>
          {/* Styled Hair Cap */}
          <mesh position={[0, 0.045, -0.015]} castShadow>
            <sphereGeometry args={[0.129, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color="#1E293B" roughness={0.75} />
          </mesh>
          {/* Eyes */}
          <mesh position={[-0.042, 0.012, 0.114]}>
            <sphereGeometry args={[0.014, 10, 10]} />
            <meshStandardMaterial color="#0F172A" roughness={0.2} />
          </mesh>
          <mesh position={[0.042, 0.012, 0.114]}>
            <sphereGeometry args={[0.014, 10, 10]} />
            <meshStandardMaterial color="#0F172A" roughness={0.2} />
          </mesh>
        </group>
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
