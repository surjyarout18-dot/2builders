import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface VehicleSpec {
  id: string;
  kind: 'sedan' | 'suv' | 'motorbike' | 'bicycle';
  laneZ: number;
  dir: 1 | -1;
  speed: number;
  startOffset: number;
  color: string;
}

interface PedestrianSpec {
  id: string;
  z: number;
  dir: 1 | -1;
  speed: number;
  startOffset: number;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
}

const MovingVehicle: React.FC<{
  spec: VehicleSpec;
  centerX: number;
  roadY: number;
  isNight: boolean;
}> = ({ spec, centerX, roadY, isNight }) => {
  const groupRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Mesh | null)[]>([]);
  const xRef = useRef<number>(centerX + spec.startOffset);
  const span = 52;

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    xRef.current += spec.dir * spec.speed * dt;
    if (spec.dir === 1 && xRef.current > centerX + span) xRef.current = centerX - span;
    if (spec.dir === -1 && xRef.current < centerX - span) xRef.current = centerX + span;

    if (groupRef.current) {
      groupRef.current.position.set(xRef.current, roadY, spec.laneZ);
    }
    for (const w of wheelRefs.current) {
      if (w) w.rotation.z -= spec.speed * dt * 2.1;
    }
  });

  const yaw = spec.dir === 1 ? 0 : Math.PI;
  const lightIntensity = isNight ? 2.4 : 0.35;

  if (spec.kind === 'motorbike' || spec.kind === 'bicycle') {
    const isMoto = spec.kind === 'motorbike';
    return (
      <group ref={groupRef} position={[centerX + spec.startOffset, roadY, spec.laneZ]} rotation={[0, yaw, 0]}>
        {/* Front & Rear Wheels */}
        {[-0.58, 0.58].map((wx, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              wheelRefs.current[idx] = el;
            }}
            position={[wx, 0.28, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.28, 0.28, isMoto ? 0.14 : 0.06, 16]} />
            <meshStandardMaterial color="#0F172A" roughness={0.7} />
          </mesh>
        ))}

        {/* Chassis Frame */}
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[isMoto ? 1.28 : 1.05, isMoto ? 0.28 : 0.14, isMoto ? 0.32 : 0.14]} />
          <meshStandardMaterial color={spec.color} metalness={0.55} roughness={0.32} />
        </mesh>

        {/* Handlebars */}
        <mesh position={[0.45, 0.78, 0]} castShadow>
          <boxGeometry args={[0.1, 0.08, 0.52]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Headlight & Taillight */}
        <mesh position={[0.66, 0.62, 0]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={lightIntensity} />
        </mesh>
        <mesh position={[-0.66, 0.54, 0]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={isNight ? 2.0 : 0.5} />
        </mesh>

        {/* Seated Rider */}
        <group position={[-0.08, 0.64, 0]}>
          <mesh position={[0.05, 0.3, 0]} rotation={[0, 0, -0.25]} castShadow>
            <capsuleGeometry args={[0.13, 0.3, 8, 12]} />
            <meshStandardMaterial color={isMoto ? '#1E293B' : '#0284C7'} roughness={0.6} />
          </mesh>
          <mesh position={[0.14, 0.62, 0]} castShadow>
            <sphereGeometry args={[0.12, 14, 14]} />
            <meshStandardMaterial color={isMoto ? '#F8FAFC' : '#E8BEAC'} roughness={0.35} />
          </mesh>
        </group>
      </group>
    );
  }

  const isSuv = spec.kind === 'suv';
  const bodyLen = isSuv ? 4.35 : 4.1;
  const bodyW = isSuv ? 1.85 : 1.75;
  const bodyH = isSuv ? 0.68 : 0.56;
  const cabinLen = isSuv ? 2.4 : 1.95;
  const cabinH = isSuv ? 0.62 : 0.5;

  return (
    <group ref={groupRef} position={[centerX + spec.startOffset, roadY, spec.laneZ]} rotation={[0, yaw, 0]}>
      {/* Four Wheels */}
      {[
        [-1.3, 0.3, bodyW / 2 - 0.06],
        [-1.3, 0.3, -bodyW / 2 + 0.06],
        [1.3, 0.3, bodyW / 2 - 0.06],
        [1.3, 0.3, -bodyW / 2 + 0.06],
      ].map(([wx, wy, wz], idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            wheelRefs.current[idx] = el;
          }}
          position={[wx, wy, wz]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.32, 0.32, 0.2, 18]} />
          <meshStandardMaterial color="#0F172A" roughness={0.75} />
        </mesh>
      ))}

      {/* Lower Body */}
      <mesh position={[0, 0.3 + bodyH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyLen, bodyH, bodyW]} />
        <meshStandardMaterial color={spec.color} metalness={0.55} roughness={0.28} />
      </mesh>

      {/* Upper Glass Cabin */}
      <mesh position={[-0.18, 0.3 + bodyH + cabinH / 2 - 0.02, 0]} castShadow>
        <boxGeometry args={[cabinLen, cabinH, bodyW - 0.22]} />
        <meshStandardMaterial color={spec.color} metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[-0.18, 0.3 + bodyH + cabinH / 2 - 0.01, 0]}>
        <boxGeometry args={[cabinLen + 0.04, cabinH - 0.14, bodyW - 0.18]} />
        <meshPhysicalMaterial color="#1E293B" roughness={0.12} metalness={0.3} />
      </mesh>

      {/* Headlights */}
      {[-bodyW * 0.34, bodyW * 0.34].map((hz, i) => (
        <mesh key={`hl_${i}`} position={[bodyLen / 2 + 0.01, 0.56, hz]}>
          <boxGeometry args={[0.04, 0.14, 0.26]} />
          <meshStandardMaterial color="#FEFCE8" emissive="#FEF08A" emissiveIntensity={lightIntensity} />
        </mesh>
      ))}

      {/* Taillights */}
      {[-bodyW * 0.34, bodyW * 0.34].map((tz, i) => (
        <mesh key={`tl_${i}`} position={[-bodyLen / 2 - 0.01, 0.58, tz]}>
          <boxGeometry args={[0.04, 0.12, 0.28]} />
          <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={isNight ? 2.2 : 0.45} />
        </mesh>
      ))}

      {/* Subtle Night Headlight Road Pool */}
      {isNight && (
        <mesh position={[bodyLen / 2 + 2.1, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.0, 1.8]} />
          <meshBasicMaterial color="#FEF08A" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

const WalkingPedestrian: React.FC<{
  spec: PedestrianSpec;
  centerX: number;
  groundY: number;
}> = ({ spec, centerX, groundY }) => {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const xRef = useRef<number>(centerX + spec.startOffset);
  const phaseRef = useRef<number>(Math.abs(spec.startOffset) * 0.5);
  const span = 42;

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    xRef.current += spec.dir * spec.speed * dt;
    if (spec.dir === 1 && xRef.current > centerX + span) xRef.current = centerX - span;
    if (spec.dir === -1 && xRef.current < centerX - span) xRef.current = centerX + span;

    phaseRef.current += dt * spec.speed * 5.6;
    const swing = Math.sin(phaseRef.current) * 0.46;
    const bob = Math.abs(Math.cos(phaseRef.current)) * 0.025;

    if (groupRef.current) {
      groupRef.current.position.set(xRef.current, groundY + bob, spec.z);
    }
    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.72;
    if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.72;
  });

  const yaw = spec.dir === 1 ? Math.PI / 2 : -Math.PI / 2;

  return (
    <group ref={groupRef} position={[centerX + spec.startOffset, groundY, spec.z]} rotation={[0, yaw, 0]}>
      {/* Left Leg */}
      <group ref={leftLegRef} position={[-0.09, 0.74, 0]}>
        <mesh position={[0, -0.35, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.52, 6, 12]} />
          <meshStandardMaterial color={spec.pantsColor} roughness={0.75} />
        </mesh>
      </group>
      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.09, 0.74, 0]}>
        <mesh position={[0, -0.35, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.52, 6, 12]} />
          <meshStandardMaterial color={spec.pantsColor} roughness={0.75} />
        </mesh>
      </group>

      {/* Torso */}
      <mesh position={[0, 1.04, 0]} castShadow>
        <capsuleGeometry args={[0.145, 0.34, 8, 16]} />
        <meshStandardMaterial color={spec.shirtColor} roughness={0.65} />
      </mesh>

      {/* Left Arm */}
      <group ref={leftArmRef} position={[-0.2, 1.2, 0]}>
        <mesh position={[0, -0.21, 0]} castShadow>
          <capsuleGeometry args={[0.042, 0.34, 6, 10]} />
          <meshStandardMaterial color={spec.shirtColor} roughness={0.65} />
        </mesh>
      </group>
      {/* Right Arm */}
      <group ref={rightArmRef} position={[0.2, 1.2, 0]}>
        <mesh position={[0, -0.21, 0]} castShadow>
          <capsuleGeometry args={[0.042, 0.34, 6, 10]} />
          <meshStandardMaterial color={spec.shirtColor} roughness={0.65} />
        </mesh>
      </group>

      {/* Head + Hair */}
      <group position={[0, 1.44, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.115, 16, 16]} />
          <meshStandardMaterial color="#E8BEAC" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.04, -0.01]}>
          <sphereGeometry args={[0.119, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color={spec.hairColor} roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
};

interface NeighborhoodTrafficProps {
  centerX: number;
  plotFront: number;
  isNight: boolean;
}

export const NeighborhoodTraffic: React.FC<NeighborhoodTrafficProps> = ({
  centerX,
  plotFront,
  isNight,
}) => {
  const roadCenterZ = plotFront + 3.4;

  const vehicles: VehicleSpec[] = useMemo(
    () => [
      { id: 'car_e1', kind: 'sedan', laneZ: roadCenterZ + 1.25, dir: 1, speed: 6.2, startOffset: -36, color: '#E2E8F0' },
      { id: 'car_e2', kind: 'suv', laneZ: roadCenterZ + 1.25, dir: 1, speed: 5.4, startOffset: -6, color: '#3B82F6' },
      { id: 'moto_e1', kind: 'motorbike', laneZ: roadCenterZ + 0.55, dir: 1, speed: 7.4, startOffset: 24, color: '#EF4444' },
      { id: 'car_w1', kind: 'suv', laneZ: roadCenterZ - 1.25, dir: -1, speed: 5.8, startOffset: 30, color: '#1E293B' },
      { id: 'car_w2', kind: 'sedan', laneZ: roadCenterZ - 1.25, dir: -1, speed: 6.4, startOffset: -18, color: '#B91C1C' },
      { id: 'bike_w1', kind: 'bicycle', laneZ: roadCenterZ - 2.35, dir: -1, speed: 3.1, startOffset: 10, color: '#10B981' },
      { id: 'moto_w2', kind: 'motorbike', laneZ: roadCenterZ - 0.55, dir: -1, speed: 7.1, startOffset: 46, color: '#F59E0B' },
    ],
    [roadCenterZ]
  );

  const pedestrians: PedestrianSpec[] = useMemo(
    () => [
      { id: 'ped_1', z: plotFront + 0.15, dir: 1, speed: 1.25, startOffset: -22, shirtColor: '#38BDF8', pantsColor: '#1E293B', hairColor: '#271C15' },
      { id: 'ped_2', z: plotFront + 0.48, dir: -1, speed: 1.1, startOffset: 16, shirtColor: '#F43F5E', pantsColor: '#334155', hairColor: '#4A2C1D' },
      { id: 'ped_3', z: plotFront + 0.25, dir: 1, speed: 1.38, startOffset: 4, shirtColor: '#F59E0B', pantsColor: '#0F172A', hairColor: '#1E293B' },
      { id: 'ped_4', z: plotFront + 0.52, dir: -1, speed: 1.05, startOffset: -30, shirtColor: '#10B981', pantsColor: '#334155', hairColor: '#6B4423' },
      { id: 'ped_5', z: roadCenterZ + 3.25, dir: 1, speed: 1.2, startOffset: 28, shirtColor: '#A855F7', pantsColor: '#1E293B', hairColor: '#111827' },
    ],
    [plotFront, roadCenterZ]
  );

  return (
    <group>
      {/* Continuous Sidewalks (both sides of street) */}
      <mesh position={[centerX, -0.145, plotFront + 0.3]} receiveShadow>
        <boxGeometry args={[120, 0.04, 1.15]} />
        <meshStandardMaterial color={isNight ? '#475569' : '#CBD5E1'} roughness={0.82} />
      </mesh>
      <mesh position={[centerX, -0.145, roadCenterZ + 3.25]} receiveShadow>
        <boxGeometry args={[120, 0.04, 1.15]} />
        <meshStandardMaterial color={isNight ? '#475569' : '#CBD5E1'} roughness={0.82} />
      </mesh>

      {/* Road Dashed Center Lane Markings */}
      {[-42, -34, -26, -18, -10, -2, 6, 14, 22, 30, 38].map((dx) => (
        <mesh key={dx} position={[centerX + dx, -0.146, roadCenterZ]}>
          <boxGeometry args={[3.2, 0.01, 0.14]} />
          <meshBasicMaterial color={isNight ? '#FDE047' : '#F8FAFC'} opacity={0.85} transparent />
        </mesh>
      ))}

      {/* Streetlight Poles along Sidewalk Curb */}
      {[-28, -10, 8, 26].map((lx) => (
        <group key={`lamp_${lx}`} position={[centerX + lx, -0.15, plotFront + 0.72]}>
          <mesh position={[0, 1.9, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.075, 3.8, 10]} />
            <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 3.8, 0.25]}>
            <boxGeometry args={[0.18, 0.08, 0.55]} />
            <meshStandardMaterial color="#334155" metalness={0.6} />
          </mesh>
          <mesh position={[0, 3.74, 0.42]}>
            <boxGeometry args={[0.14, 0.04, 0.24]} />
            <meshStandardMaterial
              color={isNight ? '#FEF9C3' : '#CBD5E1'}
              emissive={isNight ? '#FBBF24' : '#000000'}
              emissiveIntensity={isNight ? 2.4 : 0}
            />
          </mesh>
        </group>
      ))}

      {/* Moving Cars & Bikes */}
      {vehicles.map((v) => (
        <MovingVehicle key={v.id} spec={v} centerX={centerX} roadY={-0.15} isNight={isNight} />
      ))}

      {/* Walking Sidewalk Pedestrians */}
      {pedestrians.map((p) => (
        <WalkingPedestrian key={p.id} spec={p} centerX={centerX} groundY={-0.125} />
      ))}
    </group>
  );
};
