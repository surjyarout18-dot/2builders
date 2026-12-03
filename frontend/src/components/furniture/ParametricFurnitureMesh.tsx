import React from 'react';
import { FurnitureItem } from '../../types/architectural';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

export const ParametricFurnitureMesh: React.FC<{ item: FurnitureItem }> = ({ item }) => {
  const {
    selectedEntity,
    setSelectedEntity,
    draggingFurnitureId3D,
    setDraggingFurniture3D,
    isFirstPerson,
  } = useFloorPlanStore();
  const isSelected = selectedEntity.type === 'furniture' && selectedEntity.id === item.id;
  const isDraggingThis = draggingFurnitureId3D === item.id;
  const baseColor = isDraggingThis ? '#38BDF8' : isSelected ? '#00F0FF' : item.color || '#64748B';

  const renderPreset = () => {
    switch (item.preset) {
      case 'sofa_3seat':
      case 'armchair':
        return (
          <group>
            {/* Soft Woven Area Rug */}
            {item.preset === 'sofa_3seat' && (
              <mesh position={[0, 0.016, item.depth * 0.45]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[item.width + 0.55, item.depth + 0.85]} />
                <meshStandardMaterial color="#DCD5C9" roughness={0.95} />
              </mesh>
            )}
            <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[item.width, 0.34, item.depth]} />
              <meshStandardMaterial color={baseColor} roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.52, -item.depth * 0.36]} castShadow>
              <boxGeometry args={[item.width, 0.45, item.depth * 0.24]} />
              <meshStandardMaterial color={baseColor} roughness={0.78} />
            </mesh>
            <mesh position={[-item.width / 2 + 0.09, 0.42, 0]} castShadow>
              <boxGeometry args={[0.16, 0.32, item.depth]} />
              <meshStandardMaterial color={baseColor} roughness={0.78} />
            </mesh>
            <mesh position={[item.width / 2 - 0.09, 0.42, 0]} castShadow>
              <boxGeometry args={[0.16, 0.32, item.depth]} />
              <meshStandardMaterial color={baseColor} roughness={0.78} />
            </mesh>
            {/* Accent Cushions */}
            <mesh position={[-item.width * 0.28, 0.44, -item.depth * 0.14]} rotation={[0.15, 0, 0.1]}>
              <boxGeometry args={[0.32, 0.24, 0.12]} />
              <meshStandardMaterial color="#B45309" roughness={0.85} />
            </mesh>
            <mesh position={[item.width * 0.28, 0.44, -item.depth * 0.14]} rotation={[0.15, 0, -0.1]}>
              <boxGeometry args={[0.32, 0.24, 0.12]} />
              <meshStandardMaterial color="#0F766E" roughness={0.85} />
            </mesh>
          </group>
        );

      case 'queen_bed':
        return (
          <group>
            {/* Plush Under-Bed Rug */}
            <mesh position={[0, 0.016, 0.12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[item.width + 0.85, item.depth + 0.35]} />
              <meshStandardMaterial color="#D8D0C5" roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
              <boxGeometry args={[item.width, 0.42, item.depth]} />
              <meshStandardMaterial color={isSelected ? '#00F0FF' : '#F8FAFC'} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.27, item.depth * 0.14]} castShadow>
              <boxGeometry args={[item.width + 0.02, 0.41, item.depth * 0.66]} />
              <meshStandardMaterial color={baseColor} roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.55, -item.depth / 2 + 0.06]} castShadow>
              <boxGeometry args={[item.width, 0.95, 0.1]} />
              <meshStandardMaterial color="#5C3A21" roughness={0.6} />
            </mesh>
            <mesh position={[-item.width * 0.24, 0.5, -item.depth * 0.32]} castShadow>
              <boxGeometry args={[item.width * 0.36, 0.12, 0.36]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
            </mesh>
            <mesh position={[item.width * 0.24, 0.5, -item.depth * 0.32]} castShadow>
              <boxGeometry args={[item.width * 0.36, 0.12, 0.36]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
            </mesh>
            {/* Twin Bedside Nightstands + Warm Table Lamps */}
            {[-item.width / 2 - 0.24, item.width / 2 + 0.24].map((nx, idx) => (
              <group key={idx} position={[nx, 0, -item.depth / 2 + 0.22]}>
                <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.36, 0.46, 0.36]} />
                  <meshStandardMaterial color="#6D4C3D" roughness={0.65} />
                </mesh>
                <mesh position={[0, 0.55, 0]}>
                  <cylinderGeometry args={[0.09, 0.12, 0.16, 16]} />
                  <meshStandardMaterial color="#FFFBEB" emissive="#FCD34D" emissiveIntensity={1.15} roughness={0.3} />
                </mesh>
              </group>
            ))}
          </group>
        );

      case 'wardrobe':
        return (
          <group>
            <mesh position={[0, item.height / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[item.width, item.height, item.depth]} />
              <meshStandardMaterial color={baseColor} roughness={0.55} />
            </mesh>
            <mesh position={[0, item.height / 2, item.depth / 2 + 0.005]}>
              <boxGeometry args={[0.02, item.height - 0.1, 0.01]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
          </group>
        );

      case 'bathtub':
        return (
          <group>
            <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
              <boxGeometry args={[item.width, 0.52, item.depth]} />
              <meshStandardMaterial color={isSelected ? '#00F0FF' : '#F8FAFC'} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.52, 0]}>
              <boxGeometry args={[item.width - 0.16, 0.06, item.depth - 0.16]} />
              <meshStandardMaterial color="#BAE6FD" roughness={0.1} metalness={0.2} />
            </mesh>
          </group>
        );

      case 'plant_pot':
        return (
          <group>
            <mesh position={[0, 0.22, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.13, 0.42, 16]} />
              <meshStandardMaterial color="#B45309" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.72, 0]} castShadow>
              <sphereGeometry args={[0.26, 16, 16]} />
              <meshStandardMaterial color={isSelected ? '#00F0FF' : '#15803D'} roughness={0.8} />
            </mesh>
          </group>
        );

      case 'dining_table':
      case 'coffee_table':
      case 'office_desk':
        return (
          <group>
            <mesh position={[0, item.height - 0.03, 0]} castShadow receiveShadow>
              <boxGeometry args={[item.width, 0.06, item.depth]} />
              <meshStandardMaterial color={baseColor} roughness={0.48} />
            </mesh>
            {[
              [-item.width / 2 + 0.07, -item.depth / 2 + 0.07],
              [item.width / 2 - 0.07, -item.depth / 2 + 0.07],
              [-item.width / 2 + 0.07, item.depth / 2 - 0.07],
              [item.width / 2 - 0.07, item.depth / 2 - 0.07],
            ].map(([lx, lz], i) => (
              <mesh key={i} position={[lx, (item.height - 0.06) / 2, lz]} castShadow>
                <boxGeometry args={[0.06, item.height - 0.06, 0.06]} />
                <meshStandardMaterial color="#334155" roughness={0.5} />
              </mesh>
            ))}
            {/* Four Dining Chairs around Dining Table */}
            {item.preset === 'dining_table' &&
              [
                [-item.width * 0.25, -item.depth / 2 - 0.14, 0],
                [item.width * 0.25, -item.depth / 2 - 0.14, 0],
                [-item.width * 0.25, item.depth / 2 + 0.14, Math.PI],
                [item.width * 0.25, item.depth / 2 + 0.14, Math.PI],
              ].map(([cx, cz, rotY], idx) => (
                <group key={`chair_${idx}`} position={[cx, 0, cz]} rotation={[0, rotY, 0]}>
                  <mesh position={[0, 0.24, 0]} castShadow>
                    <boxGeometry args={[0.38, 0.44, 0.36]} />
                    <meshStandardMaterial color="#D6CFC2" roughness={0.78} />
                  </mesh>
                  <mesh position={[0, 0.62, -0.15]} castShadow>
                    <boxGeometry args={[0.38, 0.4, 0.06]} />
                    <meshStandardMaterial color="#C5BCB0" roughness={0.78} />
                  </mesh>
                </group>
              ))}
          </group>
        );

      case 'kitchen_counter':
      case 'kitchen_island':
      case 'toilet_vanity':
      default:
        return (
          <group>
            <mesh position={[0, (item.height - 0.05) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[item.width, item.height - 0.05, item.depth]} />
              <meshStandardMaterial color={baseColor} roughness={0.6} />
            </mesh>
            <mesh position={[0, item.height - 0.025, 0]} castShadow>
              <boxGeometry args={[item.width + 0.04, 0.05, item.depth + 0.04]} />
              <meshStandardMaterial color="#F1F5F9" roughness={0.22} metalness={0.1} />
            </mesh>
            {/* Kitchen Sink & 4-Burner Hob Details */}
            {(item.preset === 'kitchen_counter' || item.preset === 'kitchen_island') && (
              <>
                <mesh position={[-item.width * 0.24, item.height + 0.005, 0]}>
                  <boxGeometry args={[0.48, 0.015, 0.36]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.25} />
                </mesh>
                <mesh position={[item.width * 0.24, item.height + 0.006, 0]}>
                  <boxGeometry args={[0.52, 0.015, 0.38]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.18} metalness={0.6} />
                </mesh>
              </>
            )}
            {/* Vanity Sink Bowl */}
            {item.preset === 'toilet_vanity' && (
              <mesh position={[0, item.height + 0.012, 0]}>
                <cylinderGeometry args={[0.18, 0.16, 0.03, 20]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.15} metalness={0.08} />
              </mesh>
            )}
          </group>
        );
    }
  };

  return (
    <group
      position={[item.position.x, 0, item.position.z]}
      rotation={[0, item.rotation_y, 0]}
      onPointerDown={(e) => {
        if (isFirstPerson) return;
        e.stopPropagation();
        setSelectedEntity({ type: 'furniture', id: item.id });
        setDraggingFurniture3D(item.id);
      }}
      onPointerUp={(e) => {
        if (draggingFurnitureId3D) {
          e.stopPropagation();
          setDraggingFurniture3D(null);
        }
      }}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        setSelectedEntity({ type: 'furniture', id: item.id });
      }}
    >
      {renderPreset()}
      {isSelected && (
        <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(item.width, item.depth) * 0.55, Math.max(item.width, item.depth) * 0.62, 32]} />
          <meshBasicMaterial color="#00F0FF" transparent opacity={0.7} />
        </mesh>
      )}
    </group>
  );
};
