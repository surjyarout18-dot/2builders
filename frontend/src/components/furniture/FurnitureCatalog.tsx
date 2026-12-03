import React from 'react';
import { Armchair, Bath, Bed, Briefcase, MousePointerClick, Sparkles, Trees, Utensils, X } from 'lucide-react';
import { PendingFurnitureSpec, useFloorPlanStore } from '../../store/useFloorPlanStore';

const CATALOG_ITEMS: (PendingFurnitureSpec & { icon: React.ComponentType<{ className?: string }> })[] = [
  { name: '3-Seat Sofa', category: 'living', preset: 'sofa_3seat', width: 2.1, depth: 0.9, height: 0.82, color: '#3B82F6', rotation_y: 0, icon: Armchair },
  { name: 'Lounge Armchair', category: 'living', preset: 'armchair', width: 0.9, depth: 0.85, height: 0.8, color: '#6366F1', rotation_y: 0, icon: Armchair },
  { name: 'Coffee Table', category: 'living', preset: 'coffee_table', width: 1.15, depth: 0.65, height: 0.42, color: '#92400E', rotation_y: 0, icon: Utensils },
  { name: 'Queen Bed', category: 'bedroom', preset: 'queen_bed', width: 1.65, depth: 2.05, height: 0.95, color: '#CBD5E1', rotation_y: 0, icon: Bed },
  { name: 'Wardrobe Closet', category: 'bedroom', preset: 'wardrobe', width: 1.5, depth: 0.6, height: 2.0, color: '#785134', rotation_y: 0, icon: Bed },
  { name: 'Dining Table', category: 'dining', preset: 'dining_table', width: 1.5, depth: 0.9, height: 0.76, color: '#92400E', rotation_y: 0, icon: Utensils },
  { name: 'Kitchen Counter', category: 'kitchen', preset: 'kitchen_counter', width: 2.0, depth: 0.65, height: 0.9, color: '#CBD5E1', rotation_y: 0, icon: Utensils },
  { name: 'Kitchen Island', category: 'kitchen', preset: 'kitchen_island', width: 1.8, depth: 0.9, height: 0.9, color: '#94A3B8', rotation_y: 0, icon: Utensils },
  { name: 'Study Desk', category: 'office', preset: 'office_desk', width: 1.4, depth: 0.75, height: 0.76, color: '#64748B', rotation_y: 0, icon: Briefcase },
  { name: 'Bath Vanity', category: 'bathroom', preset: 'toilet_vanity', width: 1.0, depth: 0.55, height: 0.85, color: '#F1F5F9', rotation_y: 0, icon: Bath },
  { name: 'Bathtub', category: 'bathroom', preset: 'bathtub', width: 1.65, depth: 0.78, height: 0.56, color: '#E0F2FE', rotation_y: 0, icon: Bath },
  { name: 'Indoor Plant', category: 'decor', preset: 'plant_pot', width: 0.55, depth: 0.55, height: 1.1, color: '#15803D', rotation_y: 0, icon: Trees },
];

export const FurnitureCatalog: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { model, activeFloorIndex, selectedEntity, setPendingFurniture, autoFurnishRoom } = useFloorPlanStore();
  if (!isOpen) return null;

  const floor = model.floors[activeFloorIndex] || model.floors[0];
  const selectedRoom =
    selectedEntity.type === 'room'
      ? floor?.rooms.find((r) => r.id === selectedEntity.id)
      : floor?.rooms[0];

  const handleSelectForPlacement = (spec: PendingFurnitureSpec) => {
    setPendingFurniture({ ...spec });
    onClose();
  };

  const handleAutoFurnish = () => {
    if (!selectedRoom) return;
    autoFurnishRoom(selectedRoom.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-[#1F2942] bg-[#111726] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1F2942] px-5 py-4 bg-[#0A0D14]">
          <div>
            <h2 className="text-base font-bold text-[#F1F5F9]">Room Furniture Placement</h2>
            <p className="text-xs text-[#94A3B8]">
              Pick an item and click inside any room (2D or 3D) to place it with zero overlap
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#1F2942] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {selectedRoom && (
          <div className="flex items-center justify-between border-b border-[#1F2942] bg-[#0D1322] px-5 py-2.5">
            <span className="text-xs text-[#CBD5E1]">
              Target Room: <strong className="text-[#00F0FF]">{selectedRoom.name}</strong>
            </span>
            <button
              onClick={handleAutoFurnish}
              className="flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-[#070A14] hover:bg-[#34D399]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Auto-Furnish {selectedRoom.name}</span>
            </button>
          </div>
        )}

        <div className="grid flex-1 grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto p-5">
          {CATALOG_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.preset}
                onClick={() => handleSelectForPlacement(item)}
                className="group flex flex-col gap-2 rounded-xl border border-[#1F2942] bg-[#0B101D] p-3 text-left hover:border-[#00F0FF] hover:bg-[#00F0FF]/5 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00F0FF]/10 text-[#00F0FF]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <MousePointerClick className="h-3.5 w-3.5 text-[#00F0FF] opacity-0 group-hover:opacity-100" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#F1F5F9]">{item.name}</div>
                  <div className="font-mono text-[10px] text-[#94A3B8]">
                    {item.width}m × {item.depth}m
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
