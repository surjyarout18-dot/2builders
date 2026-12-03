import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { PointXZ, Wall } from '../../types/architectural';
import {
  computeWallTrim,
  isPointInPolygon,
  pointToSegmentDist,
  polygonCentroid,
  roomDimensionsSummary,
  validateFurniturePlacement,
  validateOpeningOnWall,
} from '../../utils/geometrySolver';
import { Toolbar2D } from './Toolbar2D';
import { CalibrationModal } from './CalibrationModal';
import { AlertTriangle, RotateCw, X } from 'lucide-react';

export const Canvas2D: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const underlayImgRef = useRef<HTMLImageElement | null>(null);

  const {
    model,
    viewMode,
    activeFloorIndex,
    activeTool,
    selectedEntity,
    setSelectedEntity,
    addWall,
    addBoxRoom,
    addDoorAtPoint,
    addWindowAtPoint,
    addStair,
    addColumn,
    pendingFurniture,
    setPendingFurniture,
    rotatePendingFurniture,
    placePendingFurnitureAt,
    moveFurniturePosition,
    companionEnabled,
    companionPos,
    underlayImage,
    showUnderlay,
    unitSystem,
    conflictMessage,
    clearConflictMessage,
  } = useFloorPlanStore();

  const floor = model.floors[activeFloorIndex] || model.floors[0];

  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 80, y: 80 });
  const [zoom, setZoom] = useState<number>(36);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [draggingFurnitureId, setDraggingFurnitureId] = useState<string | null>(null);
  const [lastMouse, setLastMouse] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [drawStart, setDrawStart] = useState<PointXZ | null>(null);
  const [cursorWorld, setCursorWorld] = useState<PointXZ>({ x: 0, z: 0 });
  const [measureA, setMeasureA] = useState<PointXZ | null>(null);
  const [measureB, setMeasureB] = useState<PointXZ | null>(null);
  const [isCalibOpen, setIsCalibOpen] = useState<boolean>(false);
  const [underlayReady, setUnderlayReady] = useState<number>(0);

  const fitViewToPlan = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !floor) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 50 || rect.height < 50) return;

    const pts = floor.walls.flatMap((w) => [w.start, w.end]);
    if (pts.length === 0) {
      setPan({ x: rect.width * 0.2, y: rect.height * 0.2 });
      setZoom(42);
      return;
    }

    const minX = Math.min(...pts.map((p) => p.x));
    const maxX = Math.max(...pts.map((p) => p.x));
    const minZ = Math.min(...pts.map((p) => p.z));
    const maxZ = Math.max(...pts.map((p) => p.z));
    const spanX = Math.max(2, maxX - minX);
    const spanZ = Math.max(2, maxZ - minZ);

    const padW = rect.width * 0.78;
    const padH = rect.height * 0.72;
    const nextZoom = Math.max(14, Math.min(72, Math.min(padW / spanX, padH / spanZ)));

    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    setZoom(nextZoom);
    setPan({
      x: rect.width / 2 - cx * nextZoom,
      y: rect.height / 2 - cz * nextZoom + 14,
    });
  }, [floor]);

  useEffect(() => {
    fitViewToPlan();
  }, [model.project_id, activeFloorIndex, viewMode]);

  useEffect(() => {
    if (!underlayImage) {
      underlayImgRef.current = null;
      return;
    }
    const img = new Image();
    img.src = underlayImage;
    img.onload = () => {
      underlayImgRef.current = img;
      setUnderlayReady((v) => v + 1);
    };
  }, [underlayImage]);

  const screenToWorld = useCallback(
    (sx: number, sy: number, applySnap = snapToGrid): PointXZ => {
      const wx = (sx - pan.x) / zoom;
      const wz = (sy - pan.y) / zoom;
      if (applySnap) {
        return {
          x: Math.round(wx / 0.25) * 0.25,
          z: Math.round(wz / 0.25) * 0.25,
        };
      }
      return { x: wx, z: wz };
    },
    [pan, zoom, snapToGrid]
  );

  const worldToScreen = useCallback(
    (wx: number, wz: number) => ({ x: wx * zoom + pan.x, y: wz * zoom + pan.y }),
    [pan, zoom]
  );

  const formatDist = useCallback(
    (m: number) => (unitSystem === 'imperial' ? `${(m * 3.28084).toFixed(1)} ft` : `${m.toFixed(2)}m`),
    [unitSystem]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !floor) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;

    ctx.fillStyle = '#0A0D14';
    ctx.fillRect(0, 0, W, H);

    // CAD Grid
    const halfStep = zoom / 2;
    if (halfStep >= 10) {
      ctx.strokeStyle = '#11182A';
      ctx.lineWidth = 1;
      for (let x = pan.x % halfStep; x < W; x += halfStep) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = pan.y % halfStep; y < H; y += halfStep) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#182238';
    ctx.lineWidth = 1;
    for (let x = pan.x % zoom; x < W; x += zoom) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = pan.y % zoom; y < H; y += zoom) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    if (showUnderlay && underlayImgRef.current) {
      ctx.save();
      ctx.globalAlpha = 0.32;
      const img = underlayImgRef.current;
      const scale = model.calibration.meters_per_pixel || 0.02;
      const topLeft = worldToScreen(0, 0);
      ctx.drawImage(img, topLeft.x, topLeft.y, img.width * scale * zoom, img.height * scale * zoom);
      ctx.restore();
    }

    // 1. Rooms
    for (const room of floor.rooms) {
      if (room.polygon.length < 3) continue;
      const isSel = selectedEntity.type === 'room' && selectedEntity.id === room.id;
      ctx.beginPath();
      const p0 = worldToScreen(room.polygon[0].x, room.polygon[0].z);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < room.polygon.length; i++) {
        const pi = worldToScreen(room.polygon[i].x, room.polygon[i].z);
        ctx.lineTo(pi.x, pi.y);
      }
      ctx.closePath();
      ctx.fillStyle = isSel ? 'rgba(0, 240, 255, 0.16)' : 'rgba(56, 189, 248, 0.07)';
      ctx.fill();

      const c = polygonCentroid(room.polygon);
      const sc = worldToScreen(c.x, c.z);
      const dims = roomDimensionsSummary(room);
      if (dims.length * zoom > 46) {
        ctx.fillStyle = isSel ? '#00F0FF' : '#F1F5F9';
        ctx.font = '600 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(room.name, sc.x, sc.y - 5);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 10px JetBrains Mono, monospace';
        const areaStr =
          unitSystem === 'imperial' ? `${room.area_sqft.toFixed(0)} ft²` : `${room.area_sqm.toFixed(1)} m²`;
        ctx.fillText(areaStr, sc.x, sc.y + 9);
      }
    }

    // 2. Furniture
    for (const f of floor.furniture) {
      const isSel = selectedEntity.type === 'furniture' && selectedEntity.id === f.id;
      const sc = worldToScreen(f.position.x, f.position.z);
      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.rotate(-f.rotation_y);
      ctx.fillStyle = isSel ? 'rgba(0,240,255,0.28)' : 'rgba(148,163,184,0.22)';
      ctx.strokeStyle = isSel ? '#00F0FF' : '#64748B';
      ctx.lineWidth = 1.5;
      const fw = f.width * zoom;
      const fd = f.depth * zoom;
      ctx.fillRect(-fw / 2, -fd / 2, fw, fd);
      ctx.strokeRect(-fw / 2, -fd / 2, fw, fd);
      if (fw > 26) {
        ctx.fillStyle = '#E2E8F0';
        ctx.font = '9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(f.name, 0, 3);
      }
      ctx.restore();
    }

    // 3. Stairs
    for (const st of floor.stairs) {
      const a = worldToScreen(st.start.x, st.start.z);
      const b = worldToScreen(st.end.x, st.end.z);
      ctx.save();
      ctx.strokeStyle = selectedEntity.id === st.id ? '#00F0FF' : '#F59E0B';
      ctx.lineWidth = st.width * zoom;
      ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
    }

    // 4. Walls
    for (const wall of floor.walls) {
      const len = Math.hypot(wall.end.x - wall.start.x, wall.end.z - wall.start.z);
      if (len < 0.05) continue;
      const ux = (wall.end.x - wall.start.x) / len;
      const uz = (wall.end.z - wall.start.z) / len;
      const { sMin, sMax } = computeWallTrim(wall, floor.walls);
      const p1 = worldToScreen(wall.start.x + ux * sMin, wall.start.z + uz * sMin);
      const p2 = worldToScreen(wall.start.x + ux * sMax, wall.start.z + uz * sMax);
      const isSel = selectedEntity.type === 'wall' && selectedEntity.id === wall.id;

      ctx.strokeStyle = isSel ? '#00F0FF' : wall.wall_type === 'exterior' ? '#F8FAFC' : '#CBD5E1';
      ctx.lineWidth = Math.max(2.5, wall.thickness * zoom);
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      if ((isSel || (len >= 2.2 && zoom >= 28)) && len * zoom >= 48) {
        const nx = -uz;
        const nz = ux;
        const mid = worldToScreen((wall.start.x + wall.end.x) / 2, (wall.start.z + wall.end.z) / 2);
        const lx = mid.x + nx * 13;
        const ly = mid.y + nz * 13;
        ctx.fillStyle = 'rgba(10, 13, 20, 0.82)';
        ctx.fillRect(lx - 19, ly - 7, 38, 13);
        ctx.fillStyle = isSel ? '#00F0FF' : '#94A3B8';
        ctx.font = '600 9px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(formatDist(len), lx, ly + 3);
      }
    }

    // 5. Columns
    for (const col of floor.columns) {
      const sc = worldToScreen(col.position.x, col.position.z);
      const sz = col.radius_or_size * zoom;
      ctx.fillStyle = selectedEntity.id === col.id ? '#00F0FF' : '#E2E8F0';
      if (col.shape === 'round') {
        ctx.beginPath(); ctx.arc(sc.x, sc.y, sz / 2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillRect(sc.x - sz / 2, sc.y - sz / 2, sz, sz);
      }
    }

    // 6. Doors
    for (const d of floor.doors) {
      const host = floor.walls.find((w) => w.id === d.wall_id);
      const angle = host ? Math.atan2(host.end.z - host.start.z, host.end.x - host.start.x) : 0;
      const sc = worldToScreen(d.position.x, d.position.z);
      const dw = d.width * zoom;
      const wallPx = (host ? host.thickness : 0.18) * zoom;
      const isSel = selectedEntity.type === 'door' && selectedEntity.id === d.id;

      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.rotate(angle);
      ctx.fillStyle = '#0A0D14';
      ctx.fillRect(-dw / 2, -wallPx / 2 - 1, dw, wallPx + 2);
      const dir = d.swing_direction === 'left' ? -1 : 1;
      ctx.strokeStyle = isSel ? '#00F0FF' : '#38BDF8';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(-dw / 2, 0, dw, dir < 0 ? -Math.PI / 2 : 0, dir < 0 ? 0 : Math.PI / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-dw / 2, 0);
      ctx.lineTo(-dw / 2, dir * dw);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Windows
    for (const win of floor.windows) {
      const host = floor.walls.find((w) => w.id === win.wall_id);
      const angle = host ? Math.atan2(host.end.z - host.start.z, host.end.x - host.start.x) : 0;
      const sc = worldToScreen(win.position.x, win.position.z);
      const ww = win.width * zoom;
      const wallPx = (host ? host.thickness : 0.2) * zoom;
      const isSel = selectedEntity.type === 'window' && selectedEntity.id === win.id;

      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.rotate(angle);
      ctx.fillStyle = '#0A0D14';
      ctx.fillRect(-ww / 2, -wallPx / 2, ww, wallPx);
      ctx.strokeStyle = isSel ? '#00F0FF' : '#60A5FA';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-ww / 2, -wallPx / 3, ww, (wallPx * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(-ww / 2, 0);
      ctx.lineTo(ww / 2, 0);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Pending Furniture Ghost Preview
    if (pendingFurniture) {
      const check = validateFurniturePlacement(
        {
          position: cursorWorld,
          width: pendingFurniture.width,
          depth: pendingFurniture.depth,
          rotation_y: pendingFurniture.rotation_y,
        },
        floor.walls,
        floor.furniture
      );
      const sc = worldToScreen(cursorWorld.x, cursorWorld.z);
      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.rotate(-pendingFurniture.rotation_y);
      ctx.fillStyle = check.valid ? 'rgba(16,185,129,0.28)' : 'rgba(239,68,68,0.35)';
      ctx.strokeStyle = check.valid ? '#10B981' : '#EF4444';
      ctx.lineWidth = 2;
      const fw = pendingFurniture.width * zoom;
      const fd = pendingFurniture.depth * zoom;
      ctx.fillRect(-fw / 2, -fd / 2, fw, fd);
      ctx.strokeRect(-fw / 2, -fd / 2, fw, fd);
      ctx.restore();
    }

    // 9. Home Robo Companion indicator in 2D
    if (companionEnabled) {
      const rsc = worldToScreen(companionPos.x, companionPos.z);
      ctx.fillStyle = '#00F0FF';
      ctx.beginPath();
      ctx.arc(rsc.x, rsc.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0A0D14';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 10. Live Drawing Previews
    if (drawStart && (activeTool === 'wall' || activeTool === 'stair')) {
      const a = worldToScreen(drawStart.x, drawStart.z);
      const b = worldToScreen(cursorWorld.x, cursorWorld.z);
      ctx.strokeStyle = activeTool === 'stair' ? '#F59E0B' : '#00F0FF';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
      const dist = Math.hypot(cursorWorld.x - drawStart.x, cursorWorld.z - drawStart.z);
      ctx.fillStyle = '#00F0FF';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText(formatDist(dist), (a.x + b.x) / 2, (a.y + b.y) / 2 - 10);
    }

    if (drawStart && activeTool === 'rect_room') {
      const a = worldToScreen(drawStart.x, drawStart.z);
      const b = worldToScreen(cursorWorld.x, cursorWorld.z);
      ctx.strokeStyle = '#00F0FF';
      ctx.fillStyle = 'rgba(0, 240, 255, 0.1)';
      ctx.lineWidth = 2;
      ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    }

    if ((activeTool === 'door' || activeTool === 'window') && floor.walls.length > 0) {
      let bestWall: Wall | null = null;
      let bestDist = 0.7;
      for (const w of floor.walls) {
        const hit = pointToSegmentDist(cursorWorld.x, cursorWorld.z, w.start.x, w.start.z, w.end.x, w.end.z);
        if (hit.dist < bestDist) {
          bestDist = hit.dist;
          bestWall = w;
        }
      }
      if (bestWall) {
        const len = Math.hypot(bestWall.end.x - bestWall.start.x, bestWall.end.z - bestWall.start.z);
        const ux = (bestWall.end.x - bestWall.start.x) / len;
        const uz = (bestWall.end.z - bestWall.start.z) / len;
        const sProj = (cursorWorld.x - bestWall.start.x) * ux + (cursorWorld.z - bestWall.start.z) * uz;
        const ow = activeTool === 'door' ? 0.9 : 1.4;
        const check = validateOpeningOnWall(bestWall, floor.walls, floor.doors, floor.windows, sProj, ow);
        const sc = worldToScreen(bestWall.start.x + ux * check.clampedS, bestWall.start.z + uz * check.clampedS);
        const ang = Math.atan2(bestWall.end.z - bestWall.start.z, bestWall.end.x - bestWall.start.x);
        ctx.save();
        ctx.translate(sc.x, sc.y);
        ctx.rotate(ang);
        ctx.strokeStyle = check.valid ? '#10B981' : '#EF4444';
        ctx.fillStyle = check.valid ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.35)';
        ctx.lineWidth = 2;
        ctx.fillRect((-ow * zoom) / 2, -6, ow * zoom, 12);
        ctx.strokeRect((-ow * zoom) / 2, -6, ow * zoom, 12);
        ctx.restore();
      }
    }

    if (measureA) {
      const a = worldToScreen(measureA.x, measureA.z);
      const bPt = measureB || cursorWorld;
      const b = worldToScreen(bPt.x, bPt.z);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const d = Math.hypot(bPt.x - measureA.x, bPt.z - measureA.z);
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.fillText(formatDist(d), (a.x + b.x) / 2, (a.y + b.y) / 2 - 10);
    }
  }, [
    floor,
    pan,
    zoom,
    selectedEntity,
    activeTool,
    drawStart,
    cursorWorld,
    measureA,
    measureB,
    pendingFurniture,
    companionEnabled,
    companionPos,
    showUnderlay,
    underlayReady,
    model.calibration.meters_per_pixel,
    unitSystem,
    worldToScreen,
    formatDist,
  ]);

  const handlePointerPress = (sx: number, sy: number, clientX: number, clientY: number) => {
    const pt = screenToWorld(sx, sy);
    const rawPt = screenToWorld(sx, sy, false);
    clearConflictMessage();

    if (pendingFurniture) {
      placePendingFurnitureAt(pt);
      return;
    }

    if (activeTool === 'select') {
      const d = floor.doors.find((item) => Math.hypot(item.position.x - rawPt.x, item.position.z - rawPt.z) < 0.55);
      if (d) { setSelectedEntity({ type: 'door', id: d.id }); return; }

      const win = floor.windows.find((item) => Math.hypot(item.position.x - rawPt.x, item.position.z - rawPt.z) < 0.6);
      if (win) { setSelectedEntity({ type: 'window', id: win.id }); return; }

      const furn = floor.furniture.find((f) => {
        const dx = rawPt.x - f.position.x;
        const dz = rawPt.z - f.position.z;
        const cosR = Math.cos(-f.rotation_y);
        const sinR = Math.sin(-f.rotation_y);
        const lx = dx * cosR - dz * sinR;
        const lz = dx * sinR + dz * cosR;
        return Math.abs(lx) < f.width / 2 + 0.28 && Math.abs(lz) < f.depth / 2 + 0.28;
      });
      if (furn) {
        setSelectedEntity({ type: 'furniture', id: furn.id });
        setDraggingFurnitureId(furn.id);
        return;
      }

      const wall = floor.walls.find(
        (w) => pointToSegmentDist(rawPt.x, rawPt.z, w.start.x, w.start.z, w.end.x, w.end.z).dist < 0.3
      );
      if (wall) { setSelectedEntity({ type: 'wall', id: wall.id }); return; }

      const room = floor.rooms.find((r) => isPointInPolygon(rawPt.x, rawPt.z, r.polygon));
      if (room) { setSelectedEntity({ type: 'room', id: room.id }); return; }

      setSelectedEntity({ type: null, id: null });
      setIsPanning(true);
      setLastMouse({ x: clientX, y: clientY });
      return;
    }

    if (activeTool === 'wall' || activeTool === 'rect_room' || activeTool === 'stair') {
      if (!drawStart) {
        setDrawStart(pt);
      } else {
        if (activeTool === 'wall') addWall(drawStart, pt);
        else if (activeTool === 'rect_room') addBoxRoom(drawStart, pt);
        else if (activeTool === 'stair') addStair(drawStart, pt);
        setDrawStart(null);
      }
      return;
    }

    if (activeTool === 'door') { addDoorAtPoint(rawPt); return; }
    if (activeTool === 'window') { addWindowAtPoint(rawPt); return; }
    if (activeTool === 'column') { addColumn(pt); return; }
    if (activeTool === 'measure') {
      if (!measureA || (measureA && measureB)) {
        setMeasureA(rawPt);
        setMeasureB(null);
      } else {
        setMeasureB(rawPt);
      }
    }
  };

  const handlePointerDrag = (sx: number, sy: number, clientX: number, clientY: number) => {
    if (isPanning) {
      setPan((p) => ({ x: p.x + clientX - lastMouse.x, y: p.y + clientY - lastMouse.y }));
      setLastMouse({ x: clientX, y: clientY });
      return;
    }
    const worldPt = screenToWorld(sx, sy);
    setCursorWorld(worldPt);
    if (draggingFurnitureId) {
      moveFurniturePosition(draggingFurnitureId, worldPt);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (e.button === 1 || e.button === 2 || e.altKey) {
      setIsPanning(true);
      setLastMouse({ x: e.clientX, y: e.clientY });
      return;
    }
    handlePointerPress(sx, sy, e.clientX, e.clientY);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    handlePointerDrag(e.clientX - rect.left, e.clientY - rect.top, e.clientX, e.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    handlePointerPress(t.clientX - rect.left, t.clientY - rect.top, t.clientX, t.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    handlePointerDrag(t.clientX - rect.left, t.clientY - rect.top, t.clientX, t.clientY);
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggingFurnitureId(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const factor = e.deltaY < 0 ? 1.12 : 0.9;
    setZoom((z) => Math.max(10, Math.min(200, z * factor)));
  };

  const measuredMeters =
    measureA && measureB ? Math.hypot(measureB.x - measureA.x, measureB.z - measureA.z) : 0;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0A0D14]">
      <Toolbar2D
        onOpenCalibration={() => setIsCalibOpen(true)}
        onResetView={fitViewToPlan}
        snapToGrid={snapToGrid}
        onToggleSnap={() => setSnapToGrid((s) => !s)}
      />

      {pendingFurniture && (
        <div className="absolute left-3 top-14 z-30 flex items-center gap-2 rounded-xl border border-[#00F0FF]/50 bg-[#070A14]/92 px-3 py-1.5 text-xs text-white shadow-xl backdrop-blur-md">
          <span>
            Tap room to place <strong className="text-[#00F0FF]">{pendingFurniture.name}</strong>
          </span>
          <button
            onClick={rotatePendingFurniture}
            className="flex items-center gap-1 rounded bg-[#161F33] px-2 py-0.5 text-[11px] text-[#00F0FF]"
          >
            <RotateCw className="h-3 w-3" /> R
          </button>
          <button onClick={() => setPendingFurniture(null)} className="text-[#94A3B8] hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {conflictMessage && (
        <div className="absolute left-3 top-16 z-30 flex items-center gap-2 rounded-xl border border-[#EF4444]/50 bg-[#7F1D1D]/90 px-3 py-2 text-xs font-medium text-[#FEE2E2] shadow-xl backdrop-blur-md">
          <AlertTriangle className="h-4 w-4 text-[#FCA5A5]" />
          <span>{conflictMessage}</span>
        </div>
      )}

      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleMouseUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className="h-full w-full cursor-crosshair touch-none"
      />

      <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 rounded-lg border border-[#1F2942] bg-[#0B101D]/85 px-2 py-1 font-mono text-[10px] text-[#94A3B8]">
        X: {formatDist(cursorWorld.x)} · Z: {formatDist(cursorWorld.z)} · {Math.round((zoom / 48) * 100)}%
      </div>

      <CalibrationModal
        isOpen={isCalibOpen}
        onClose={() => setIsCalibOpen(false)}
        measuredMeters={measuredMeters}
      />
    </div>
  );
};
