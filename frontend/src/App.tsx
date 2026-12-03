import React, { useEffect, useState } from 'react';
import { Navbar } from './components/navbar/Navbar';
import { Canvas2D } from './components/canvas2d/Canvas2D';
import { BuildingScene } from './components/viewer3d/BuildingScene';
import { PropertiesPanel } from './components/inspector/PropertiesPanel';
import { FloorLevelBar } from './components/floors/FloorLevelBar';
import { LandingPage } from './components/landing/LandingPage';
import { UploadPlanModal } from './components/dashboard/UploadPlanModal';
import { PromptToPlanModal } from './components/generator/PromptToPlanModal';
import { FurnitureCatalog } from './components/furniture/FurnitureCatalog';
import { ScheduleTakeoffsModal } from './components/schedule/ScheduleTakeoffsModal';
import { ExportModal } from './components/export/ExportModal';
import { useFloorPlanStore } from './store/useFloorPlanStore';

export default function App() {
  const {
    currentPage,
    viewMode,
    setActiveTool,
    deleteSelected,
    undo,
    redo,
    pendingFurniture,
    setPendingFurniture,
    rotatePendingFurniture,
  } = useFloorPlanStore();

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isPromptOpen, setIsPromptOpen] = useState(false);
  const [isFurnitureOpen, setIsFurnitureOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        setIsUploadOpen(false);
        setIsPromptOpen(false);
        setIsFurnitureOpen(false);
        setIsScheduleOpen(false);
        setIsExportOpen(false);
        setPendingFurniture(null);
        return;
      }

      if (pendingFurniture && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        rotatePendingFurniture();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelected();
        return;
      }

      const keyMap: Record<string, Parameters<typeof setActiveTool>[0]> = {
        v: 'select',
        w: 'wall',
        r: 'rect_room',
        d: 'door',
        n: 'window',
        s: 'stair',
        c: 'column',
        m: 'measure',
      };
      const tool = keyMap[e.key.toLowerCase()];
      if (tool && currentPage === 'studio') {
        setActiveTool(tool);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentPage,
    deleteSelected,
    pendingFurniture,
    redo,
    rotatePendingFurniture,
    setActiveTool,
    setPendingFurniture,
    undo,
  ]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0A0D14] text-[#F1F5F9] font-sans antialiased">
      {currentPage === 'landing' ? (
        <div className="h-full w-full overflow-y-auto">
          <LandingPage onOpenPromptStudio={() => setIsPromptOpen(true)} />
        </div>
      ) : (
        <>
          <Navbar
            onOpenUpload={() => setIsUploadOpen(true)}
            onOpenPromptStudio={() => setIsPromptOpen(true)}
            onOpenFurniture={() => setIsFurnitureOpen(true)}
            onOpenSchedule={() => setIsScheduleOpen(true)}
            onOpenExport={() => setIsExportOpen(true)}
          />

          <main className="relative flex flex-1 overflow-hidden">
            {viewMode === 'split' && (
              <>
                <div className="relative h-full w-1/2 border-r border-[#1F2942]">
                  <Canvas2D />
                </div>
                <div className="relative h-full w-1/2">
                  <BuildingScene />
                </div>
              </>
            )}

            {viewMode === '2d' && (
              <div className="relative h-full w-full">
                <Canvas2D />
              </div>
            )}

            {(viewMode === '3d' || viewMode === 'walkthrough') && (
              <div className="relative h-full w-full">
                <BuildingScene />
              </div>
            )}

            <FloorLevelBar />
            <PropertiesPanel onOpenFurniture={() => setIsFurnitureOpen(true)} />
          </main>
        </>
      )}

      <UploadPlanModal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} />
      <PromptToPlanModal isOpen={isPromptOpen} onClose={() => setIsPromptOpen(false)} />
      <FurnitureCatalog isOpen={isFurnitureOpen} onClose={() => setIsFurnitureOpen(false)} />
      <ScheduleTakeoffsModal isOpen={isScheduleOpen} onClose={() => setIsScheduleOpen(false)} />
      <ExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
    </div>
  );
}
