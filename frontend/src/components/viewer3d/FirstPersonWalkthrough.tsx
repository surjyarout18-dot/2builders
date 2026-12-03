import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Door, Wall } from '../../types/architectural';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { isBlockedByWalls } from '../../utils/geometrySolver';

export const FirstPersonWalkthrough: React.FC<{
  walls: Wall[];
  doors: Door[];
  eyeHeight: number;
}> = ({ walls, doors, eyeHeight }) => {
  const { camera, gl } = useThree();
  const {
    walkthroughPosition,
    setWalkthroughPosition,
    walkthroughPath,
    clearWalkthroughPath,
  } = useFloorPlanStore();

  const keys = useRef<Record<string, boolean>>({});
  const yaw = useRef<number>(0);
  const pitch = useRef<number>(0);
  const dragging = useRef<boolean>(false);
  const pathIdxRef = useRef<number>(0);

  useEffect(() => {
    camera.position.set(walkthroughPosition.x, eyeHeight, walkthroughPosition.z);
  }, [camera, eyeHeight]);

  useEffect(() => {
    pathIdxRef.current = 0;
  }, [walkthroughPath]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        clearWalkthroughPath();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    const onMouseDown = () => {
      dragging.current = true;
    };
    const onMouseUp = () => {
      dragging.current = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging.current && document.pointerLockElement !== gl.domElement) return;
      yaw.current -= e.movementX * 0.0025;
      pitch.current = Math.max(-1.1, Math.min(1.1, pitch.current - e.movementY * 0.0025));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    gl.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      gl.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [gl, clearWalkthroughPath]);

  useFrame((_, delta) => {
    const dt = Math.min(0.06, delta);
    const euler = new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);

    // 1. Tap-to-navigate automatic doorway walking
    if (walkthroughPath.length > 0 && pathIdxRef.current < walkthroughPath.length) {
      const target = walkthroughPath[pathIdxRef.current];
      const dx = target.x - camera.position.x;
      const dz = target.z - camera.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.2) {
        pathIdxRef.current += 1;
        if (pathIdxRef.current >= walkthroughPath.length) {
          clearWalkthroughPath();
        }
      } else {
        const step = Math.min(dist, 3.2 * dt);
        const nx = camera.position.x + (dx / dist) * step;
        const nz = camera.position.z + (dz / dist) * step;
        // Smoothly face direction of travel
        const desiredYaw = Math.atan2(-dx, -dz);
        yaw.current = THREE.MathUtils.lerp(yaw.current, desiredYaw, 0.1);
        if (!isBlockedByWalls(nx, nz, walls, doors, 0.16)) {
          camera.position.x = nx;
          camera.position.z = nz;
          setWalkthroughPosition({ x: nx, y: eyeHeight, z: nz });
        } else {
          // Advance waypoint if edge blocked
          pathIdxRef.current += 1;
        }
      }
      camera.position.y = eyeHeight;
      return;
    }

    // 2. Manual WASD / Arrow movement with doorway pass-through + wall sliding
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw.current);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw.current);
    const move = new THREE.Vector3();

    if (keys.current['KeyW'] || keys.current['ArrowUp']) move.add(forward);
    if (keys.current['KeyS'] || keys.current['ArrowDown']) move.sub(forward);
    if (keys.current['KeyD'] || keys.current['ArrowRight']) move.add(right);
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) move.sub(right);

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(3.5 * dt);
      let nextX = camera.position.x;
      let nextZ = camera.position.z;

      if (!isBlockedByWalls(nextX + move.x, nextZ, walls, doors, 0.18)) {
        nextX += move.x;
      }
      if (!isBlockedByWalls(nextX, nextZ + move.z, walls, doors, 0.18)) {
        nextZ += move.z;
      }

      if (nextX !== camera.position.x || nextZ !== camera.position.z) {
        camera.position.x = nextX;
        camera.position.z = nextZ;
        setWalkthroughPosition({ x: nextX, y: eyeHeight, z: nextZ });
      }
    }
    camera.position.y = eyeHeight;
  });

  return null;
};
