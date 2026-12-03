import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Floor, Roof } from '../../types/architectural';

interface ParametricRoofMeshProps {
  topFloor: Floor;
  roof: Roof;
}

export const ParametricRoofMesh: React.FC<ParametricRoofMeshProps> = ({ topFloor, roof }) => {
  const geometry = useMemo(() => {
    if (!roof.visible) return null;
    const pts = topFloor.walls.flatMap((w) => [w.start, w.end]);
    if (pts.length === 0) return null;

    const minX = Math.min(...pts.map((p) => p.x)) - roof.overhang;
    const maxX = Math.max(...pts.map((p) => p.x)) + roof.overhang;
    const minZ = Math.min(...pts.map((p) => p.z)) - roof.overhang;
    const maxZ = Math.max(...pts.map((p) => p.z)) + roof.overhang;

    const baseY = topFloor.elevation + topFloor.height;
    const spanX = maxX - minX;
    const spanZ = maxZ - minZ;
    const pitchRad = THREE.MathUtils.degToRad(Math.max(5, Math.min(45, roof.pitch)));

    const positions: number[] = [];
    const pushTri = (a: number[], b: number[], c: number[]) => {
      positions.push(...a, ...b, ...c);
    };

    const c0 = [minX, baseY, minZ];
    const c1 = [maxX, baseY, minZ];
    const c2 = [maxX, baseY, maxZ];
    const c3 = [minX, baseY, maxZ];

    if (roof.roof_type === 'flat') {
      const topY = baseY + roof.thickness;
      const t0 = [minX, topY, minZ];
      const t1 = [maxX, topY, minZ];
      const t2 = [maxX, topY, maxZ];
      const t3 = [minX, topY, maxZ];
      pushTri(t0, t2, t1);
      pushTri(t0, t3, t2);
      // Fascia sides
      pushTri(c0, c1, t1); pushTri(c0, t1, t0);
      pushTri(c1, c2, t2); pushTri(c1, t2, t1);
      pushTri(c2, c3, t3); pushTri(c2, t3, t2);
      pushTri(c3, c0, t0); pushTri(c3, t0, t3);
    } else if (roof.roof_type === 'shed') {
      const highY = baseY + Math.tan(pitchRad) * spanZ * 0.65;
      const h0 = [minX, highY, minZ];
      const h1 = [maxX, highY, minZ];
      pushTri(h0, c2, h1);
      pushTri(h0, c3, c2);
      // Gable cheeks
      pushTri(c0, h0, c3);
      pushTri(c1, c2, h1);
      pushTri(c0, c1, h1);
      pushTri(c0, h1, h0);
    } else if (roof.roof_type === 'hip') {
      const inset = Math.min(spanX, spanZ) * 0.42;
      const peakY = baseY + Math.tan(pitchRad) * (Math.min(spanX, spanZ) * 0.5);
      if (spanX >= spanZ) {
        const rl = [minX + inset, peakY, (minZ + maxZ) / 2];
        const rr = [maxX - inset, peakY, (minZ + maxZ) / 2];
        pushTri(c0, rr, rl); pushTri(c0, c1, rr);
        pushTri(c3, rl, rr); pushTri(c3, rr, c2);
        pushTri(c0, rl, c3); pushTri(c1, c2, rr);
      } else {
        const rt = [(minX + maxX) / 2, peakY, minZ + inset];
        const rb = [(minX + maxX) / 2, peakY, maxZ - inset];
        pushTri(c0, rb, c3); pushTri(c0, rt, rb);
        pushTri(c1, rb, rt); pushTri(c1, c2, rb);
        pushTri(c0, c1, rt); pushTri(c3, rb, c2);
      }
    } else {
      // gable
      if (spanX >= spanZ) {
        const peakY = baseY + Math.tan(pitchRad) * (spanZ / 2);
        const rl = [minX, peakY, (minZ + maxZ) / 2];
        const rr = [maxX, peakY, (minZ + maxZ) / 2];
        pushTri(c0, rr, rl); pushTri(c0, c1, rr);
        pushTri(c3, rl, rr); pushTri(c3, rr, c2);
        // End gable triangles
        pushTri(c0, rl, c3);
        pushTri(c1, c2, rr);
      } else {
        const peakY = baseY + Math.tan(pitchRad) * (spanX / 2);
        const rt = [(minX + maxX) / 2, peakY, minZ];
        const rb = [(minX + maxX) / 2, peakY, maxZ];
        pushTri(c0, rb, c3); pushTri(c0, rt, rb);
        pushTri(c1, rb, rt); pushTri(c1, c2, rb);
        pushTri(c0, c1, rt);
        pushTri(c3, rb, c2);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.computeVertexNormals();
    return geom;
  }, [topFloor, roof]);

  if (!roof.visible || !geometry) return null;

  const colorMap: Record<string, string> = {
    slate_shingle: '#334155',
    terracotta: '#B4533C',
    zinc_standing_seam: '#475569',
    timber_shingle: '#785134',
  };

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        color={colorMap[roof.material] || '#334155'}
        roughness={0.58}
        metalness={0.22}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};
