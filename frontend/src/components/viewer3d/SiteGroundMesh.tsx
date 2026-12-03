import React, { useMemo } from 'react';
import { Floor, Site } from '../../types/architectural';

export const SiteGroundMesh: React.FC<{ site: Site; groundFloor?: Floor }> = ({ site, groundFloor }) => {
  const { center, footprint } = useMemo(() => {
    const pts = groundFloor?.walls.flatMap((w) => [w.start, w.end]) || [];
    if (pts.length === 0) {
      return {
        center: { x: 5, z: 4 },
        footprint: { cx: 5, cz: 4, w: 10.6, d: 8.6 },
      };
    }
    const minX = Math.min(...pts.map((p) => p.x));
    const maxX = Math.max(...pts.map((p) => p.x));
    const minZ = Math.min(...pts.map((p) => p.z));
    const maxZ = Math.max(...pts.map((p) => p.z));
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    return {
      center: { x: cx, z: cz },
      footprint: { cx, cz, w: maxX - minX + 0.8, d: maxZ - minZ + 0.8 },
    };
  }, [groundFloor]);

  const plotW = Math.max(site.plot_width, footprint.w + 8);
  const plotD = Math.max(site.plot_depth, footprint.d + 8);

  return (
    <group>
      {/* Architectural Foundation Plinth under house footprint */}
      <mesh position={[footprint.cx, -0.075, footprint.cz]} receiveShadow>
        <boxGeometry args={[footprint.w, 0.15, footprint.d]} />
        <meshStandardMaterial color="#334155" roughness={0.85} />
      </mesh>

      {/* Lawn Plot */}
      {site.has_garden && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[center.x, -0.155, center.z]} receiveShadow>
          <planeGeometry args={[plotW, plotD]} />
          <meshStandardMaterial color="#243E2D" roughness={0.95} />
        </mesh>
      )}

      {/* Subtle architectural reference grid */}
      <gridHelper args={[Math.max(40, Math.ceil(Math.max(plotW, plotD) * 1.4)), 48, '#334155', '#1E293B']} position={[center.x, -0.16, center.z]} />
    </group>
  );
};
