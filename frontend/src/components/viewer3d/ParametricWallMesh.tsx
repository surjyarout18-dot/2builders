import React, { useMemo } from 'react';
import { Wall, Door, WindowItem } from '../../types/architectural';
import { computeWallTrim } from '../../utils/geometrySolver';
import { getWallTexture } from '../../utils/proceduralTextures';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

interface ParametricWallMeshProps {
  wall: Wall;
  doors: Door[];
  windows: WindowItem[];
  allWalls: Wall[];
  isDollhouse: boolean;
}

interface WallBlock {
  key: string;
  x: number;
  y: number;
  z: number;
  len: number;
  h: number;
  isTopCap?: boolean;
}

export const ParametricWallMesh: React.FC<ParametricWallMeshProps> = ({
  wall,
  doors,
  windows,
  allWalls,
  isDollhouse,
}) => {
  const { selectedEntity, setSelectedEntity } = useFloorPlanStore();
  const isSelected = selectedEntity.type === 'wall' && selectedEntity.id === wall.id;

  const wallH = isDollhouse ? Math.min(1.45, wall.height * 0.52) : wall.height;

  const { blocks, angleY } = useMemo(() => {
    const x1 = wall.start.x;
    const z1 = wall.start.z;
    const x2 = wall.end.x;
    const z2 = wall.end.z;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const wallLen = Math.hypot(dx, dz);
    if (wallLen < 0.05) return { blocks: [] as WallBlock[], angleY: 0 };

    const ux = dx / wallLen;
    const uz = dz / wallLen;
    const angle = -Math.atan2(dz, dx);
    const { sMin, sMax } = computeWallTrim(wall, allWalls);

    const openings: { start: number; end: number; bottom: number; top: number }[] = [];

    for (const d of doors) {
      if (d.wall_id !== wall.id) continue;
      const s = (d.position.x - x1) * ux + (d.position.z - z1) * uz;
      const os = Math.max(sMin + 0.03, s - d.width / 2);
      const oe = Math.min(sMax - 0.03, s + d.width / 2);
      if (oe > os + 0.04) {
        openings.push({ start: os, end: oe, bottom: 0, top: Math.min(wallH, d.height) });
      }
    }

    for (const win of windows) {
      if (win.wall_id !== wall.id) continue;
      const s = (win.position.x - x1) * ux + (win.position.z - z1) * uz;
      const os = Math.max(sMin + 0.03, s - win.width / 2);
      const oe = Math.min(sMax - 0.03, s + win.width / 2);
      if (oe > os + 0.04) {
        openings.push({
          start: os,
          end: oe,
          bottom: Math.min(wallH, win.sill_height),
          top: Math.min(wallH, win.sill_height + win.height),
        });
      }
    }

    openings.sort((a, b) => a.start - b.start);

    const cleanOps: typeof openings = [];
    let cursor = sMin;
    for (const op of openings) {
      const os = Math.max(op.start, cursor);
      if (op.end > os + 0.04) {
        cleanOps.push({ ...op, start: os });
        cursor = op.end;
      }
    }

    const out: WallBlock[] = [];
    const addBlock = (tag: string, s0: number, s1: number, y0: number, y1: number, isTopCap = false) => {
      const segLen = s1 - s0;
      const segH = y1 - y0;
      if (segLen < 0.02 || segH < 0.01) return;
      const midS = (s0 + s1) / 2;
      out.push({
        key: `${wall.id}_${tag}_${s0.toFixed(2)}_${y0.toFixed(2)}`,
        x: x1 + ux * midS,
        y: (y0 + y1) / 2,
        z: z1 + uz * midS,
        len: segLen,
        h: segH,
        isTopCap,
      });
    };

    const addSegmentedWithCap = (tag: string, s0: number, s1: number, y0: number, y1: number) => {
      if (isDollhouse && Math.abs(y1 - wallH) < 0.02 && y1 - y0 > 0.06) {
        addBlock(tag, s0, s1, y0, y1 - 0.035, false);
        addBlock(`${tag}_cap`, s0, s1, y1 - 0.035, y1, true);
      } else {
        addBlock(tag, s0, s1, y0, y1, false);
      }
    };

    let cur = sMin;
    for (const op of cleanOps) {
      if (op.start > cur + 0.01) {
        addSegmentedWithCap('pier', cur, op.start, 0, wallH);
      }
      if (op.bottom > 0.01) {
        addBlock('sill', op.start, op.end, 0, op.bottom);
      }
      if (op.top < wallH - 0.01) {
        addSegmentedWithCap('lintel', op.start, op.end, op.top, wallH);
      }
      cur = op.end;
    }
    if (cur < sMax - 0.01) {
      addSegmentedWithCap('tail', cur, sMax, 0, wallH);
    }

    return { blocks: out, angleY: angle };
  }, [wall, doors, windows, allWalls, wallH, isDollhouse]);

  const wallTexture = useMemo(
    () => (wall.wall_type === 'exterior' ? getWallTexture(wall.material_ext) : null),
    [wall.wall_type, wall.material_ext]
  );

  const baseColor = isSelected
    ? '#00F0FF'
    : wall.wall_type === 'exterior'
    ? wall.material_ext === 'brick_warm'
      ? '#C26B56'
      : wall.material_ext === 'timber_cladding'
      ? '#B7885C'
      : '#F3EFE8'
    : wall.color && wall.color !== '#F8FAFC'
    ? wall.color
    : '#ECE7DF';

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        setSelectedEntity({ type: 'wall', id: wall.id });
      }}
    >
      {blocks.map((b) => (
        <mesh
          key={b.key}
          position={[b.x, b.y, b.z]}
          rotation={[0, angleY, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[b.len, b.h, b.isTopCap ? wall.thickness + 0.008 : wall.thickness]} />
          <meshStandardMaterial
            color={b.isTopCap ? (isSelected ? '#0284C7' : '#1E293B') : baseColor}
            map={b.isTopCap ? null : wallTexture}
            roughness={b.isTopCap ? 0.5 : wall.wall_type === 'exterior' ? 0.72 : 0.8}
            metalness={0.04}
            emissive={isSelected ? '#00F0FF' : '#000000'}
            emissiveIntensity={isSelected ? 0.25 : 0}
          />
        </mesh>
      ))}
    </group>
  );
};
