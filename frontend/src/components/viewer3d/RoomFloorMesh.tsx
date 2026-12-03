import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { Lightbulb } from 'lucide-react';
import { Room } from '../../types/architectural';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { getFloorTexture } from '../../utils/proceduralTextures';
import { polygonCentroid } from '../../utils/geometrySolver';

interface RoomFloorMeshProps {
  room: Room;
  showLabels?: boolean;
}

export const RoomFloorMesh: React.FC<RoomFloorMeshProps> = ({ room, showLabels = true }) => {
  const {
    selectedEntity,
    setSelectedEntity,
    navigateToRoom,
    tapNavigateTo,
    pendingFurniture,
    placePendingFurnitureAt,
    toggleRoomLight,
    unitSystem,
  } = useFloorPlanStore();
  const isSelected = selectedEntity.type === 'room' && selectedEntity.id === room.id;
  const isLightOn = room.light_on !== false;

  const { shape, centroid } = useMemo(() => {
    if (room.polygon.length < 3) {
      return { shape: null, centroid: { x: 0, z: 0 } };
    }
    const s = new THREE.Shape();
    s.moveTo(room.polygon[0].x, -room.polygon[0].z);
    for (let i = 1; i < room.polygon.length; i++) {
      s.lineTo(room.polygon[i].x, -room.polygon[i].z);
    }
    s.closePath();
    return { shape: s, centroid: polygonCentroid(room.polygon) };
  }, [room.polygon]);

  const floorTex = useMemo(() => getFloorTexture(room.floor_material), [room.floor_material]);

  if (!shape) return null;

  const areaLabel =
    unitSystem === 'imperial'
      ? `${room.area_sqft.toFixed(0)} sq ft`
      : `${room.area_sqm.toFixed(1)} m²`;

  return (
    <group>
      {/* Top textured walkable floor surface */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 0]}
        receiveShadow
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          const pt = { x: e.point.x, z: e.point.z };
          if (pendingFurniture) {
            placePendingFurnitureAt(pt);
          } else {
            setSelectedEntity({ type: 'room', id: room.id });
            tapNavigateTo(pt, false);
          }
        }}
      >
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial
          map={floorTex}
          color={isSelected ? '#7DD3FC' : '#FFFFFF'}
          roughness={room.floor_material === 'tile_marble' ? 0.2 : 0.65}
          metalness={room.floor_material === 'tile_marble' ? 0.12 : 0.04}
          emissive={isSelected ? '#00F0FF' : '#000000'}
          emissiveIntensity={isSelected ? 0.14 : 0}
        />
      </mesh>

      {/* Recessed structural slab skirt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.13, 0]} receiveShadow>
        <extrudeGeometry args={[shape, { depth: 0.14, bevelEnabled: false }]} />
        <meshStandardMaterial color="#1E293B" roughness={0.85} />
      </mesh>

      {/* Floating Room Pill with Light ON/OFF Toggle */}
      {showLabels && (
        <Html position={[centroid.x, 0.28, centroid.z]} center distanceFactor={14} zIndexRange={[10, 0]}>
          <div
            className={`pointer-events-auto flex items-center gap-1.5 rounded-lg border px-2 py-1 backdrop-blur-md transition-all shadow-lg ${
              isSelected
                ? 'border-[#00F0FF] bg-[#0A0D14]/92 text-[#00F0FF]'
                : 'border-[#1F2942]/90 bg-[#0A0D14]/82 text-[#F1F5F9]'
            }`}
          >
            <button onClick={(e) => { e.stopPropagation(); navigateToRoom(room.id); }} className="text-left">
              <div className="text-[11px] font-bold whitespace-nowrap leading-tight">{room.name}</div>
              <div className="font-mono text-[9px] text-[#94A3B8]">{areaLabel}</div>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleRoomLight(room.id);
              }}
              title={isLightOn ? 'Turn Room Light OFF' : 'Turn Room Light ON'}
              className={`flex h-6 w-6 items-center justify-center rounded-md transition-all ${
                isLightOn
                  ? 'bg-[#F59E0B]/25 text-[#FDE047] hover:bg-[#F59E0B]/40'
                  : 'bg-[#1E293B] text-[#64748B] hover:text-[#CBD5E1]'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
            </button>
          </div>
        </Html>
      )}
    </group>
  );
};
