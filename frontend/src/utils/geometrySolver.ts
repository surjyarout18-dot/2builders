import { Door, Floor, FurnitureItem, PointXZ, Room, Wall, WindowItem } from '../types/architectural';

export function wallLength(w: Wall): number {
  return Math.hypot(w.end.x - w.start.x, w.end.z - w.start.z);
}

export function pointToSegmentDist(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): { dist: number; t: number; projX: number; projZ: number } {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-9) {
    return { dist: Math.hypot(px - x1, pz - z1), t: 0, projX: x1, projZ: z1 };
  }
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  const projX = x1 + t * dx;
  const projZ = z1 + t * dz;
  return { dist: Math.hypot(px - projX, pz - projZ), t, projX, projZ };
}

/**
 * Checks if point (px, pz) with given body radius collides with any solid wall segment,
 * automatically allowing passage through any door opening on that wall!
 */
export function isBlockedByWalls(
  px: number,
  pz: number,
  walls: Wall[],
  doors: Door[],
  radius = 0.2
): boolean {
  for (const w of walls) {
    const len = wallLength(w);
    if (len < 0.05) continue;
    const hit = pointToSegmentDist(px, pz, w.start.x, w.start.z, w.end.x, w.end.z);
    if (hit.dist >= w.thickness / 2 + radius) continue;

    const ux = (w.end.x - w.start.x) / len;
    const uz = (w.end.z - w.start.z) / len;
    const sPos = (px - w.start.x) * ux + (pz - w.start.z) * uz;

    // Check if (px, pz) lies within any door's clear opening span along this wall
    const passesThroughDoor = doors.some((d) => {
      const dHit = pointToSegmentDist(d.position.x, d.position.z, w.start.x, w.start.z, w.end.x, w.end.z);
      const onThisWall = d.wall_id === w.id || dHit.dist < w.thickness + 0.25;
      if (!onThisWall) return false;
      const dCenterS = (d.position.x - w.start.x) * ux + (d.position.z - w.start.z) * uz;
      const clearHalf = Math.max(0.28, d.width / 2 - Math.min(0.12, radius * 0.5));
      return Math.abs(sPos - dCenterS) <= clearHalf;
    });

    if (!passesThroughDoor) {
      return true;
    }
  }
  return false;
}

export function segmentCrossesSolidWall(
  a: PointXZ,
  b: PointXZ,
  walls: Wall[],
  doors: Door[],
  radius = 0.18
): boolean {
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  const steps = Math.max(2, Math.ceil(dist / 0.14));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const z = a.z + (b.z - a.z) * t;
    if (isBlockedByWalls(x, z, walls, doors, radius)) {
      return true;
    }
  }
  return false;
}

/**
 * Computes a walkable path from `start` to `goal` that routes strictly through doorways
 * and around interior corners — returns [] if no wall-free doorway route exists.
 */
export function findWalkablePath(
  start: PointXZ,
  goal: PointXZ,
  walls: Wall[],
  doors: Door[],
  rooms: Room[]
): PointXZ[] {
  if (isBlockedByWalls(goal.x, goal.z, walls, doors, 0.14)) {
    return [];
  }
  if (!segmentCrossesSolidWall(start, goal, walls, doors, 0.16)) {
    return [goal];
  }

  // Build navigation nodes: start, doorway approaches on both sides, room centroids + inset corners, goal
  const nodes: PointXZ[] = [start];
  const wallMap = new Map(walls.map((w) => [w.id, w]));

  for (const d of doors) {
    const host = d.wall_id ? wallMap.get(d.wall_id) : undefined;
    nodes.push({ x: d.position.x, z: d.position.z });
    if (host) {
      const len = wallLength(host);
      if (len > 0.1) {
        const nx = -(host.end.z - host.start.z) / len;
        const nz = (host.end.x - host.start.x) / len;
        const offset = Math.max(host.thickness / 2 + 0.55, 0.65);
        const p1 = { x: d.position.x + nx * offset, z: d.position.z + nz * offset };
        const p2 = { x: d.position.x - nx * offset, z: d.position.z - nz * offset };
        if (!isBlockedByWalls(p1.x, p1.z, walls, doors, 0.14)) nodes.push(p1);
        if (!isBlockedByWalls(p2.x, p2.z, walls, doors, 0.14)) nodes.push(p2);
      }
    }
  }

  for (const r of rooms) {
    if (r.polygon.length >= 3) {
      const c = polygonCentroid(r.polygon);
      if (!isBlockedByWalls(c.x, c.z, walls, doors, 0.14)) {
        nodes.push(c);
      }
      // Inset polygon corners help navigate around L-shaped rooms and hallways
      for (const p of r.polygon) {
        const inset = {
          x: c.x + (p.x - c.x) * 0.68,
          z: c.z + (p.z - c.z) * 0.68,
        };
        if (!isBlockedByWalls(inset.x, inset.z, walls, doors, 0.16)) {
          nodes.push(inset);
        }
      }
    }
  }

  const goalIdx = nodes.length;
  nodes.push(goal);

  const n = nodes.length;
  const distArr = new Array<number>(n).fill(Infinity);
  const prev = new Array<number>(n).fill(-1);
  const visited = new Array<boolean>(n).fill(false);
  distArr[0] = 0;

  for (let iter = 0; iter < n; iter++) {
    let u = -1;
    for (let i = 0; i < n; i++) {
      if (!visited[i] && (u === -1 || distArr[i] < distArr[u])) u = i;
    }
    if (u === -1 || distArr[u] === Infinity || u === goalIdx) break;
    visited[u] = true;

    for (let v = 0; v < n; v++) {
      if (visited[v] || u === v) continue;
      const d = Math.hypot(nodes[v].x - nodes[u].x, nodes[v].z - nodes[u].z);
      if (d > 45) continue;
      if (segmentCrossesSolidWall(nodes[u], nodes[v], walls, doors, 0.16)) continue;
      if (distArr[u] + d < distArr[v]) {
        distArr[v] = distArr[u] + d;
        prev[v] = u;
      }
    }
  }

  if (prev[goalIdx] === -1) {
    // Never walk through solid walls when no doorway route exists
    return [];
  }

  const path: PointXZ[] = [];
  let cur = goalIdx;
  while (cur !== -1 && cur !== 0) {
    path.unshift(nodes[cur]);
    cur = prev[cur];
  }
  return path;
}

function isDominantWall(w: Wall, other: Wall): boolean {
  if (w.wall_type !== other.wall_type) return w.wall_type === 'exterior';
  const l1 = wallLength(w);
  const l2 = wallLength(other);
  if (Math.abs(l1 - l2) > 0.05) return l1 > l2;
  return w.id < other.id;
}

export function computeWallTrim(wall: Wall, allWalls: Wall[]): { sMin: number; sMax: number } {
  const len = wallLength(wall);
  if (len < 0.05) return { sMin: 0, sMax: len };

  const x1 = wall.start.x;
  const z1 = wall.start.z;
  const x2 = wall.end.x;
  const z2 = wall.end.z;
  let trimStart = 0;
  let trimEnd = 0;

  for (const other of allWalls) {
    if (other.id === wall.id) continue;
    const otherLen = wallLength(other);
    if (otherLen < 0.05) continue;

    const halfOtherT = other.thickness / 2;
    const ox1 = other.start.x;
    const oz1 = other.start.z;
    const ox2 = other.end.x;
    const oz2 = other.end.z;

    const dS1 = Math.hypot(x1 - ox1, z1 - oz1);
    const dS2 = Math.hypot(x1 - ox2, z1 - oz2);
    if (dS1 < 0.09 || dS2 < 0.09) {
      if (!isDominantWall(wall, other)) {
        trimStart = Math.max(trimStart, halfOtherT);
      }
    } else {
      const hit = pointToSegmentDist(x1, z1, ox1, oz1, ox2, oz2);
      if (hit.t > 0.02 && hit.t < 0.98 && hit.dist < halfOtherT + 0.05) {
        trimStart = Math.max(trimStart, halfOtherT);
      }
    }

    const dE1 = Math.hypot(x2 - ox1, z2 - oz1);
    const dE2 = Math.hypot(x2 - ox2, z2 - oz2);
    if (dE1 < 0.09 || dE2 < 0.09) {
      if (!isDominantWall(wall, other)) {
        trimEnd = Math.max(trimEnd, halfOtherT);
      }
    } else {
      const hit = pointToSegmentDist(x2, z2, ox1, oz1, ox2, oz2);
      if (hit.t > 0.02 && hit.t < 0.98 && hit.dist < halfOtherT + 0.05) {
        trimEnd = Math.max(trimEnd, halfOtherT);
      }
    }
  }

  trimStart = Math.min(trimStart, len * 0.35);
  trimEnd = Math.min(trimEnd, len * 0.35);
  const sMin = trimStart;
  const sMax = Math.max(sMin + 0.05, len - trimEnd);
  return { sMin, sMax };
}

export function validateOpeningOnWall(
  wall: Wall,
  allWalls: Wall[],
  doors: Door[],
  windows: WindowItem[],
  sCenter: number,
  width: number,
  ignoreId?: string
): { valid: boolean; clampedS: number; reason?: string } {
  const len = wallLength(wall);
  if (len < 0.5) return { valid: false, clampedS: len / 2, reason: 'Wall too short for an opening' };

  const ux = (wall.end.x - wall.start.x) / len;
  const uz = (wall.end.z - wall.start.z) / len;
  const { sMin, sMax } = computeWallTrim(wall, allWalls);

  const cornerMargin = 0.08;
  const jambGap = 0.06;
  const halfW = width / 2;
  const minCenter = sMin + cornerMargin + halfW;
  const maxCenter = sMax - cornerMargin - halfW;

  if (minCenter > maxCenter) {
    return { valid: false, clampedS: (sMin + sMax) / 2, reason: 'Not enough clear wall span between corners' };
  }

  const clampedS = Math.max(minCenter, Math.min(maxCenter, sCenter));
  const candStart = clampedS - halfW;
  const candEnd = clampedS + halfW;

  const checkList = [
    ...doors.filter((d) => d.id !== ignoreId && d.wall_id === wall.id).map((d) => ({ pos: d.position, w: d.width })),
    ...windows.filter((w) => w.id !== ignoreId && w.wall_id === wall.id).map((w) => ({ pos: w.position, w: w.width })),
  ];

  for (const existing of checkList) {
    const es = (existing.pos.x - wall.start.x) * ux + (existing.pos.z - wall.start.z) * uz;
    const eStart = es - existing.w / 2 - jambGap;
    const eEnd = es + existing.w / 2 + jambGap;
    if (candStart < eEnd && candEnd > eStart) {
      return { valid: false, clampedS, reason: 'Overlaps an existing door or window on this wall' };
    }
  }

  return { valid: true, clampedS };
}

export function validateFurniturePlacement(
  candidate: { id?: string; position: PointXZ; width: number; depth: number; rotation_y: number },
  walls: Wall[],
  otherFurniture: FurnitureItem[]
): { valid: boolean; reason?: string } {
  const cosR = Math.abs(Math.cos(candidate.rotation_y));
  const sinR = Math.abs(Math.sin(candidate.rotation_y));
  const halfX = (candidate.width * cosR + candidate.depth * sinR) / 2;
  const halfZ = (candidate.width * sinR + candidate.depth * cosR) / 2;

  for (const w of walls) {
    const hit = pointToSegmentDist(
      candidate.position.x,
      candidate.position.z,
      w.start.x,
      w.start.z,
      w.end.x,
      w.end.z
    );
    if (hit.dist < w.thickness / 2 + Math.min(halfX, halfZ) * 0.65) {
      return { valid: false, reason: 'Furniture overlaps a wall' };
    }
  }

  for (const other of otherFurniture) {
    if (other.id === candidate.id) continue;
    const oCos = Math.abs(Math.cos(other.rotation_y));
    const oSin = Math.abs(Math.sin(other.rotation_y));
    const oHalfX = (other.width * oCos + other.depth * oSin) / 2;
    const oHalfZ = (other.width * oSin + other.depth * oCos) / 2;

    const overlapX = Math.abs(candidate.position.x - other.position.x) < halfX + oHalfX - 0.05;
    const overlapZ = Math.abs(candidate.position.z - other.position.z) < halfZ + oHalfZ - 0.05;
    if (overlapX && overlapZ) {
      return { valid: false, reason: `Overlaps ${other.name}` };
    }
  }
  return { valid: true };
}

function lineCross(w1: Wall, w2: Wall): { ix: number; iz: number } | null {
  const x1 = w1.start.x, z1 = w1.start.z, x2 = w1.end.x, z2 = w1.end.z;
  const x3 = w2.start.x, z3 = w2.start.z, x4 = w2.end.x, z4 = w2.end.z;
  const denom = (x1 - x2) * (z3 - z4) - (z1 - z2) * (x3 - x4);
  if (Math.abs(denom) < 1e-6) return null;
  const t1 = ((x1 - x3) * (z3 - z4) - (z1 - z3) * (x3 - x4)) / denom;
  const t2 = -((x1 - x2) * (z1 - z3) - (z1 - z2) * (x1 - x3)) / denom;
  if (t1 > 0.04 && t1 < 0.96 && t2 > 0.04 && t2 < 0.96) {
    return { ix: Number((x1 + t1 * (x2 - x1)).toFixed(3)), iz: Number((z1 + t1 * (z2 - z1)).toFixed(3)) };
  }
  return null;
}

export function solveFloorZeroOverlap(floor: Floor): {
  floor: Floor;
  stats: { mergedWalls: number; splitCrossings: number; adjustedOpenings: number };
} {
  let mergedWalls = 0;
  let splitCrossings = 0;
  let adjustedOpenings = 0;

  const srcWalls = floor.walls.filter((w) => wallLength(w) >= 0.15).map((w) => ({ ...w, start: { ...w.start }, end: { ...w.end } }));
  const used = new Array<boolean>(srcWalls.length).fill(false);
  let walls: Wall[] = [];

  for (let i = 0; i < srcWalls.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const cur = { ...srcWalls[i], start: { ...srcWalls[i].start }, end: { ...srcWalls[i].end } };
    let changed = true;
    while (changed) {
      changed = false;
      const len1 = wallLength(cur);
      if (len1 < 1e-4) break;
      const ux = (cur.end.x - cur.start.x) / len1;
      const uz = (cur.end.z - cur.start.z) / len1;
      const nx = -uz;
      const nz = ux;

      for (let j = 0; j < srcWalls.length; j++) {
        if (used[j]) continue;
        const w2 = srcWalls[j];
        const len2 = wallLength(w2);
        if (len2 < 1e-4) {
          used[j] = true;
          continue;
        }
        const dot = Math.abs(((w2.end.x - w2.start.x) / len2) * ux + ((w2.end.z - w2.start.z) / len2) * uz);
        if (dot < 0.998) continue;

        const offS = Math.abs((w2.start.x - cur.start.x) * nx + (w2.start.z - cur.start.z) * nz);
        const offE = Math.abs((w2.end.x - cur.start.x) * nx + (w2.end.z - cur.start.z) * nz);
        if (Math.max(offS, offE) > Math.max(cur.thickness, w2.thickness) * 0.65) continue;

        const pS = (w2.start.x - cur.start.x) * ux + (w2.start.z - cur.start.z) * uz;
        const pE = (w2.end.x - cur.start.x) * ux + (w2.end.z - cur.start.z) * uz;
        const min2 = Math.min(pS, pE);
        const max2 = Math.max(pS, pE);
        if (max2 >= -0.06 && min2 <= len1 + 0.06) {
          const sx = cur.start.x;
          const sz = cur.start.z;
          const nMin = Math.min(0, min2);
          const nMax = Math.max(len1, max2);
          cur.start = { x: Number((sx + ux * nMin).toFixed(3)), z: Number((sz + uz * nMin).toFixed(3)) };
          cur.end = { x: Number((sx + ux * nMax).toFixed(3)), z: Number((sz + uz * nMax).toFixed(3)) };
          if (w2.wall_type === 'exterior') cur.wall_type = 'exterior';
          cur.thickness = Math.max(cur.thickness, w2.thickness);
          used[j] = true;
          mergedWalls++;
          changed = true;
          break;
        }
      }
    }
    walls.push(cur);
  }

  for (let pass = 0; pass < 2; pass++) {
    let didSplit = false;
    const next: Wall[] = [];
    const skip = new Set<number>();
    for (let i = 0; i < walls.length; i++) {
      if (skip.has(i)) continue;
      let broken = false;
      for (let j = i + 1; j < walls.length; j++) {
        if (skip.has(j)) continue;
        const hit = lineCross(walls[i], walls[j]);
        if (!hit) continue;
        const subIsJ = isDominantWall(walls[i], walls[j]);
        const sub = subIsJ ? walls[j] : walls[i];
        const a: Wall = { ...sub, id: `${sub.id}_a`, end: { x: hit.ix, z: hit.iz } };
        const b: Wall = { ...sub, id: `${sub.id}_b`, start: { x: hit.ix, z: hit.iz } };
        if (subIsJ) {
          skip.add(j);
          if (wallLength(a) >= 0.15) next.push(a);
          if (wallLength(b) >= 0.15) next.push(b);
        } else {
          if (wallLength(a) >= 0.15) next.push(a);
          if (wallLength(b) >= 0.15) next.push(b);
          broken = true;
        }
        splitCrossings++;
        didSplit = true;
        if (broken) break;
      }
      if (!broken) next.push(walls[i]);
    }
    walls = next;
    if (!didSplit) break;
  }

  const resolvedDoors: Door[] = [];
  const resolvedWindows: WindowItem[] = [];

  // Convert any window separating two habitable room polygons into a connecting door
  const extraDoorsFromWindows: Door[] = [];
  const keptWindows: WindowItem[] = [];
  for (const win of floor.windows) {
    let host = walls.find((w) => w.id === win.wall_id);
    if (!host && walls.length > 0) {
      let bestD = 0.55;
      for (const w of walls) {
        const hit = pointToSegmentDist(win.position.x, win.position.z, w.start.x, w.start.z, w.end.x, w.end.z);
        if (hit.dist < bestD) {
          bestD = hit.dist;
          host = w;
        }
      }
    }
    let converted = false;
    if (host && floor.rooms.length > 1) {
      const len = wallLength(host) || 1;
      const nx = -(host.end.z - host.start.z) / len;
      const nz = (host.end.x - host.start.x) / len;
      const off = Math.max(host.thickness / 2 + 0.35, 0.45);
      const pPos = { x: win.position.x + nx * off, z: win.position.z + nz * off };
      const pNeg = { x: win.position.x - nx * off, z: win.position.z - nz * off };
      const inPos = floor.rooms.some((r) => isPointInPolygon(pPos.x, pPos.z, r.polygon));
      const inNeg = floor.rooms.some((r) => isPointInPolygon(pNeg.x, pNeg.z, r.polygon));
      if (inPos && inNeg) {
        host.wall_type = 'interior';
        extraDoorsFromWindows.push({
          id: `door_conv_${win.id}`,
          floor_id: win.floor_id,
          wall_id: host.id,
          position: win.position,
          width: Math.max(0.85, Math.min(1.3, win.width)),
          height: 2.1,
          swing_direction: 'left',
          door_type: 'single',
        });
        adjustedOpenings++;
        converted = true;
      }
    }
    if (!converted) keptWindows.push(win);
  }
  const workingDoors = [...floor.doors, ...extraDoorsFromWindows];

  for (const w of walls) {
    const len = wallLength(w);
    if (len < 0.45) continue;
    const ux = (w.end.x - w.start.x) / len;
    const uz = (w.end.z - w.start.z) / len;
    const { sMin, sMax } = computeWallTrim(w, walls);
    const uStart = sMin + 0.08;
    const uEnd = sMax - 0.08;
    if (uEnd - uStart < 0.45) continue;

    type Entry = { kind: 'door'; item: Door; s: number } | { kind: 'window'; item: WindowItem; s: number };
    const entries: Entry[] = [];

    for (const d of workingDoors) {
      const hit = pointToSegmentDist(d.position.x, d.position.z, w.start.x, w.start.z, w.end.x, w.end.z);
      if (d.wall_id === w.id || (!d.wall_id && hit.dist < 0.35)) {
        const s = (d.position.x - w.start.x) * ux + (d.position.z - w.start.z) * uz;
        entries.push({ kind: 'door', item: { ...d, wall_id: w.id }, s });
      }
    }
    for (const win of keptWindows) {
      const hit = pointToSegmentDist(win.position.x, win.position.z, w.start.x, w.start.z, w.end.x, w.end.z);
      if (win.wall_id === w.id || (!win.wall_id && hit.dist < 0.35)) {
        const s = (win.position.x - w.start.x) * ux + (win.position.z - w.start.z) * uz;
        entries.push({ kind: 'window', item: { ...win, wall_id: w.id }, s });
      }
    }

    entries.sort((a, b) => a.s - b.s);
    let cursor = uStart;
    for (const e of entries) {
      const minW = e.kind === 'door' ? 0.6 : 0.5;
      let width = Math.min(e.item.width, uEnd - uStart);
      if (width < minW) {
        adjustedOpenings++;
        continue;
      }
      let halfW = width / 2;
      let sClamped = Math.max(uStart + halfW, Math.min(uEnd - halfW, e.s));
      if (sClamped - halfW < cursor) {
        sClamped = cursor + halfW;
        adjustedOpenings++;
      }
      if (sClamped + halfW > uEnd) {
        const rem = uEnd - cursor;
        if (rem >= minW) {
          width = Number(rem.toFixed(2));
          halfW = width / 2;
          sClamped = cursor + halfW;
          adjustedOpenings++;
        } else {
          adjustedOpenings++;
          continue;
        }
      }
      const pos = {
        x: Number((w.start.x + ux * sClamped).toFixed(3)),
        z: Number((w.start.z + uz * sClamped).toFixed(3)),
      };
      if (e.kind === 'door') {
        resolvedDoors.push({ ...e.item, width, position: pos });
      } else {
        resolvedWindows.push({ ...e.item, width, position: pos });
      }
      cursor = sClamped + halfW + 0.06;
    }
  }

  return {
    floor: {
      ...floor,
      walls,
      doors: resolvedDoors,
      windows: resolvedWindows,
    },
    stats: { mergedWalls, splitCrossings, adjustedOpenings },
  };
}

export function polygonAreaSqm(polygon: PointXZ[]): number {
  if (polygon.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    sum += a.x * b.z - b.x * a.z;
  }
  return Math.abs(sum) / 2;
}

export function polygonCentroid(polygon: PointXZ[]): PointXZ {
  if (polygon.length === 0) return { x: 0, z: 0 };
  let sx = 0;
  let sz = 0;
  for (const p of polygon) {
    sx += p.x;
    sz += p.z;
  }
  return { x: sx / polygon.length, z: sz / polygon.length };
}

export function isPointInPolygon(px: number, pz: number, polygon: PointXZ[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, zi = polygon[i].z;
    const xj = polygon[j].x, zj = polygon[j].z;
    const intersect = zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function roomDimensionsSummary(room: Room): { length: number; width: number } {
  if (room.polygon.length < 3) return { length: 0, width: 0 };
  const xs = room.polygon.map((p) => p.x);
  const zs = room.polygon.map((p) => p.z);
  const dx = Math.max(...xs) - Math.min(...xs);
  const dz = Math.max(...zs) - Math.min(...zs);
  return {
    length: Number(Math.max(dx, dz).toFixed(2)),
    width: Number(Math.min(dx, dz).toFixed(2)),
  };
}
