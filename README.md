# 2builders — 2D Floor Plan to Realistic 3D House Model

An open, browser-based **2D Floor Plan to Realistic 3D House Builder & Property Explorer** built with **React + TypeScript + Three.js (React Three Fiber)** and **FastAPI + OpenCV + Shapely**, engineered for **Vercel deployment**.

## Core Capabilities

- **2D Floor Plan Image → 3D House:** Upload any 2D floor plan image (`PNG`, `JPG`, `WEBP`), calibrate real-world scale (`m` or `ft`), vectorize walls, doors, windows, and rooms, and inspect the 3D house immediately.
- **Zero-Overlap Geometry Engine:** Enforces strict non-overlapping walls (collinear merging, X-crossing splitting, L-corner & T-junction miter trimming), non-overlapping doors/windows along host walls, non-overlapping room slabs, and collision-checked furniture placement.
- **Interactive 2D CAD Editor:** Draw walls, box rooms, doors, windows, stairs, and columns with grid snapping, real-time dimension HUD, door swing indicators, and undo/redo.
- **3D Property Explorer:** Cutaway dollhouse vs. full-height walls, toggleable pitched/hip/shed/flat roofs, room-by-room jump & highlight, multi-floor switching, Day / Golden Hour / Night lighting, procedural PBR materials, and WASD First-Person Walkthrough with radar minimap.
- **AI Floor Plan Prompt Studio:** 15 curated 2D, 3D cutaway, and full house plan templates & prompt builder inspired by architectural prompt engineering workflows.
- **Free Exports:** Export `.glb`, `.obj`, `.dxf`, `.svg`, `.pdf`, and `.json` with zero watermarks.

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 18+

### Start Backend
```bash
python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Start Frontend
```bash
cd frontend
npm install
npm run dev
```

### Run Tests & Build
```bash
python -m pytest backend/tests -v
cd frontend && npm run build
```

## Documentation
See [docs/DEVELOPMENT_AND_REFERENCES.md](docs/DEVELOPMENT_AND_REFERENCES.md) for full architecture, zero-overlap invariants, feature plan, and reference mappings.
