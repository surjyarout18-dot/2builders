import jsPDF from 'jspdf';
import { ArchitecturalModel } from '../types/architectural';
import { computeWallTrim, wallLength } from './geometrySolver';
import { exportGlbApi, exportObjApi } from '../services/api';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportProjectJson(model: ArchitecturalModel) {
  const blob = new Blob([JSON.stringify(model, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${model.name.replace(/\s+/g, '_')}.json`);
}

export function exportFloorPlanSvg(model: ArchitecturalModel, floorIndex = 0) {
  const floor = model.floors[floorIndex] || model.floors[0];
  if (!floor) return;

  const pts = floor.walls.flatMap((w) => [w.start, w.end]);
  const minX = Math.min(...pts.map((p) => p.x), 0) - 1;
  const maxX = Math.max(...pts.map((p) => p.x), 10) + 1;
  const minZ = Math.min(...pts.map((p) => p.z), 0) - 1;
  const maxZ = Math.max(...pts.map((p) => p.z), 8) + 1;

  const scale = 60;
  const width = (maxX - minX) * scale;
  const height = (maxZ - minZ) * scale;
  const sx = (x: number) => ((x - minX) * scale).toFixed(1);
  const sy = (z: number) => ((z - minZ) * scale).toFixed(1);

  const lines: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width.toFixed(0)} ${height.toFixed(0)}" width="${width.toFixed(0)}" height="${height.toFixed(0)}">`,
    `<rect width="100%" height="100%" fill="#ffffff"/>`,
  ];

  for (const r of floor.rooms) {
    if (r.polygon.length < 3) continue;
    const ptsStr = r.polygon.map((p) => `${sx(p.x)},${sy(p.z)}`).join(' ');
    const cx = r.polygon.reduce((acc, p) => acc + p.x, 0) / r.polygon.length;
    const cz = r.polygon.reduce((acc, p) => acc + p.z, 0) / r.polygon.length;
    lines.push(`<polygon points="${ptsStr}" fill="#F1F5F9" stroke="none"/>`);
    lines.push(
      `<text x="${sx(cx)}" y="${sy(cz)}" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0F172A" text-anchor="middle">${r.name} (${r.area_sqm.toFixed(1)}m²)</text>`
    );
  }

  for (const w of floor.walls) {
    lines.push(
      `<line x1="${sx(w.start.x)}" y1="${sy(w.start.z)}" x2="${sx(w.end.x)}" y2="${sy(w.end.z)}" stroke="#0F172A" stroke-width="${(w.thickness * scale).toFixed(1)}" stroke-linecap="butt"/>`
    );
  }

  for (const d of floor.doors) {
    lines.push(
      `<circle cx="${sx(d.position.x)}" cy="${sy(d.position.z)}" r="${((d.width * scale) / 2).toFixed(1)}" fill="none" stroke="#0284C7" stroke-width="2" stroke-dasharray="4 3"/>`
    );
  }

  for (const win of floor.windows) {
    lines.push(
      `<circle cx="${sx(win.position.x)}" cy="${sy(win.position.z)}" r="5" fill="#38BDF8" stroke="#0284C7" stroke-width="1.5"/>`
    );
  }

  lines.push('</svg>');
  triggerDownload(new Blob([lines.join('\n')], { type: 'image/svg+xml' }), `${model.name.replace(/\s+/g, '_')}.svg`);
}

export function exportAutoCadDxf(model: ArchitecturalModel, floorIndex = 0) {
  const floor = model.floors[floorIndex] || model.floors[0];
  if (!floor) return;

  const out: string[] = ['0', 'SECTION', '2', 'ENTITIES'];
  for (const w of floor.walls) {
    out.push('0', 'LINE', '8', w.wall_type.toUpperCase(), '10', w.start.x.toFixed(4), '20', (-w.start.z).toFixed(4), '30', '0.0', '11', w.end.x.toFixed(4), '21', (-w.end.z).toFixed(4), '31', '0.0');
  }
  out.push('0', 'ENDSEC', '0', 'EOF');
  triggerDownload(new Blob([out.join('\n')], { type: 'application/dxf' }), `${model.name.replace(/\s+/g, '_')}.dxf`);
}

export function exportSpecificationPdf(model: ArchitecturalModel) {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text(`2builders — Architectural House Specification`, 14, 20);
  doc.setFontSize(12);
  doc.text(`Project: ${model.name}`, 14, 30);
  doc.text(`Stories: ${model.floors.length} | Roof: ${model.building.roof.roof_type.toUpperCase()}`, 14, 37);

  let y = 50;
  for (const floor of model.floors) {
    doc.setFontSize(13);
    doc.text(`${floor.name} (Elevation ${floor.elevation.toFixed(2)}m, Height ${floor.height.toFixed(2)}m)`, 14, y);
    y += 7;
    doc.setFontSize(10);
    const totalArea = floor.rooms.reduce((s, r) => s + r.area_sqm, 0);
    const totalWallLen = floor.walls.reduce((s, w) => s + wallLength(w), 0);
    doc.text(`Walls: ${floor.walls.length} (${totalWallLen.toFixed(1)}m) | Doors: ${floor.doors.length} | Windows: ${floor.windows.length} | Floor Area: ${totalArea.toFixed(1)} m²`, 14, y);
    y += 7;
    for (const r of floor.rooms) {
      doc.text(`• ${r.name} (${r.room_type}): ${r.area_sqm.toFixed(1)} m² / ${r.area_sqft.toFixed(0)} sq ft — ${r.floor_material}`, 18, y);
      y += 6;
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
    }
    y += 5;
  }
  doc.save(`${model.name.replace(/\s+/g, '_')}_spec.pdf`);
}

function buildClientObj(model: ArchitecturalModel): string {
  const lines: string[] = [`# 2builders House Export: ${model.name}`];
  let vOffset = 1;
  for (const floor of model.floors) {
    for (const wall of floor.walls) {
      const len = wallLength(wall);
      if (len < 0.05) continue;
      const ux = (wall.end.x - wall.start.x) / len;
      const uz = (wall.end.z - wall.start.z) / len;
      const nx = -uz;
      const nz = ux;
      const ht = wall.thickness / 2;
      const { sMin, sMax } = computeWallTrim(wall, floor.walls);
      const sx = wall.start.x + ux * sMin;
      const sz = wall.start.z + uz * sMin;
      const ex = wall.start.x + ux * sMax;
      const ez = wall.start.z + uz * sMax;
      const y0 = floor.elevation;
      const y1 = floor.elevation + wall.height;

      const verts = [
        [sx + nx * ht, y0, sz + nz * ht],
        [ex + nx * ht, y0, ez + nz * ht],
        [ex + nx * ht, y1, ez + nz * ht],
        [sx + nx * ht, y1, sz + nz * ht],
        [sx - nx * ht, y0, sz - nz * ht],
        [ex - nx * ht, y0, ez - nz * ht],
        [ex - nx * ht, y1, ez - nz * ht],
        [sx - nx * ht, y1, sz - nz * ht],
      ];
      lines.push(`o ${wall.id}`);
      verts.forEach((v) => lines.push(`v ${v[0].toFixed(4)} ${v[1].toFixed(4)} ${v[2].toFixed(4)}`));
      const faces = [
        [0, 1, 2, 3],
        [5, 4, 7, 6],
        [3, 2, 6, 7],
        [4, 5, 1, 0],
        [4, 0, 3, 7],
        [1, 5, 6, 2],
      ];
      faces.forEach((f) => lines.push(`f ${f[0] + vOffset} ${f[1] + vOffset} ${f[2] + vOffset} ${f[3] + vOffset}`));
      vOffset += 8;
    }
  }
  return lines.join('\n') + '\n';
}

export async function exportHouseObj(model: ArchitecturalModel) {
  try {
    const obj = await exportObjApi(model);
    triggerDownload(new Blob([obj], { type: 'text/plain' }), `${model.name.replace(/\s+/g, '_')}.obj`);
  } catch {
    const obj = buildClientObj(model);
    triggerDownload(new Blob([obj], { type: 'text/plain' }), `${model.name.replace(/\s+/g, '_')}.obj`);
  }
}

export async function exportHouseGlb(model: ArchitecturalModel) {
  const blob = await exportGlbApi(model);
  triggerDownload(blob, `${model.name.replace(/\s+/g, '_')}.glb`);
}
