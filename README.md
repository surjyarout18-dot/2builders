# 2builders — 2D Floor Plan to Realistic 3D House Model

An open, browser-based **2D Floor Plan to Realistic 3D House Builder & Property Explorer** powered by **React + TypeScript + Three.js (React Three Fiber)** and **FastAPI + OpenCV + Shapely**, engineered for **Vercel deployment**.

---

## Key Features

- **2D Floor Plan Image → 3D House:** Upload any 2D floor plan image (`PNG`, `JPG`, `WEBP`). OpenCV extracts structural walls, bridges doorway/window gaps, classifies openings, discovers closed rooms, and maps everything **1:1** with your uploaded underlay.
- **Strict Zero-Overlap Geometry Engine:** Enforces non-overlapping walls (collinear merging, X-crossing splitting, flush L-corner & T-junction miter trimming), non-overlapping doors/windows along host walls, non-overlapping room slabs, and collision-checked furniture placement.
- **Interactive 2D CAD Editor:** Draw walls, box rooms, doors, windows, stairs, and columns with `0.25m` grid snapping, live dimension readouts, 2-point scale calibration (`m` / `ft`), undo/redo, and drag-to-move furniture.
- **3D House Explorer & Cutaway Dollhouse:** Defaults to **imperial feet (`ft` / `sq ft`)**, **Flat Roof**, and **Night Sky** with stars, glowing moon, and warm interior lights. Toggle Cutaway walls vs Full-Height walls, switch Flat / Gable / Hip / Shed roofs, explore room-by-room, switch stories, and toggle **individual room lights ON/OFF** directly from any room pill or the Inspector.
- **Doorway-Aware Walkthrough & Tap-to-Navigate:** Walk smoothly from room to room through open doorways (`WASD` / Arrow keys + mouse drag), or tap any 3D room floor or the 2D **Tap Map** to pathfind through doorways automatically.
- **Interactive Room Furniture Placement:** Place 12 procedural 3D furniture pieces directly inside rooms in 2D or 3D (with `R` to rotate and live green/red overlap checking), or click **Auto-Furnish Room**.
- **Human-Robo Home Companion:** An articulated humanoid robo companion (`Home Robo`) walks naturally through doorways between rooms as you tap-to-navigate or explore the home.
- **3BHK, 4BHK, 5BHK & Luxury Villas:** Built-in ready-to-edit 1-story and 2-story house presets and parametric generator.
- **Mobile & Touch Ready UI:** Stacked 2D/3D split layout on phones, touch-enabled 2D CAD canvas, mobile menu drawer, and collapsible bottom-sheet Controls panel.
- **Free Unwatermarked Exports:** Export `.glb`, `.obj`, `.dxf`, `.svg`, `.pdf`, and `.json`.

---

## Full App Workflow

```
  1. Start / Input
     ├── Upload 2D Floor Plan Image (PNG / JPG / WEBP)
     ├── Pick a House Preset (3BHK / 4BHK / 5BHK / Luxury Villa)
     └── Or Open "3BHK / 4BHK / 5BHK & Villas" -> Generate 3 Variations
             │
             ▼
  2. CV Vectorization & Zero-Overlap Solver
     ├── ImagePreprocessor isolates structural walls without hollowing solid fills
     ├── WallDetector extracts H/V/diagonal walls & bridges door/window gaps
     ├── OpeningDetector classifies gaps into Doors (swing arcs) & Windows
     ├── RoomDetector polygonizes closed rooms & computes m² / sq ft areas
     └── OverlapSolver merges collinear walls, splits crossings & aligns openings
             │
             ▼
  3. Split 2D CAD Editor  <──live sync──>  3D House Explorer
     ├── 2D Plan: Refine walls, doors, windows, drag furniture, calibrate scale
     ├── 3D House: Orbit, Cutaway/Full Walls, Roof styles, Lighting presets
     ├── Tap-to-Navigate: Tap any 3D room floor or Tap Map to pathfind via doors
     ├── Walk (FPS): WASD + mouse look to walk through doorways room-to-room
     └── Home Robo Companion: Articulated 3D companion exploring the house
             │
             ▼
  4. Schedule & Export
     ├── Property Schedule: Room areas, wall linear meters, door/window counts
     └── Free Downloads: .glb | .obj | .dxf | .svg | .pdf | .json
```

### Controls & Shortcuts
| Action | Control / Shortcut |
|---|---|
| **CAD Tools (2D)** | `V` Select · `W` Wall · `R` Box Room · `D` Door · `N` Window · `S` Stair · `C` Column · `M` Measure |
| **Furniture Placement** | Select item from **Furniture** -> click room in 2D or 3D (`R` to rotate, `Esc` to cancel) |
| **Walkthrough (FPS)** | `W A S D` or Arrow keys to walk through doorways · Drag mouse to look around |
| **Tap-to-Navigate** | Click any 3D room floor, room pill, or anywhere on **Tap Map** |
| **Undo / Redo / Delete** | `Ctrl+Z` / `Ctrl+Y` (or `Ctrl+Shift+Z`) · `Delete` / `Backspace` |

---

## Project Structure

```
2builders/
├── api/
│   └── index.py                           # Vercel Python Serverless FastAPI wrapper
├── backend/
│   ├── app/
│   │   ├── main.py                        # FastAPI app & CORS config
│   │   ├── schemas.py                     # Canonical Pydantic architectural models
│   │   ├── api/endpoints.py               # Stateless CV, geometry, prompt & export APIs
│   │   ├── ai_engine/
│   │   │   ├── preprocessor.py            # Solid-wall-preserving thresholding
│   │   │   ├── wall_detector.py           # Directional walls + gap bridging + snapping
│   │   │   ├── opening_detector.py        # Door swing & window classification
│   │   │   ├── room_detector.py           # Shapely unary_union + polygonize rooms
│   │   │   ├── pipeline.py                # 1:1 image-to-3D pipeline + starter staging
│   │   │   └── layout_generator.py        # 3BHK/4BHK/5BHK/Villa parametric generator
│   │   └── geometry_engine/
│   │       ├── overlap_solver.py          # Zero-overlap wall/opening/room/furniture solver
│   │       ├── mesh_generator.py          # Watertight 3D wall & floor triangulation
│   │       ├── roof_generator.py          # Gable, hip, shed & flat roof meshes
│   │       └── glb_exporter.py            # Binary .glb & Wavefront .obj exporter
│   ├── tests/
│   │   ├── test_zero_overlap.py           # Wall/corner/opening/room/furniture invariants
│   │   └── test_api_and_cv.py             # API, CV upload, prompt & export tests
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── landing/                   # Hero Landing Page & live 3D preview
│   │   │   ├── navbar/                    # Mode switcher & workspace actions
│   │   │   ├── canvas2d/                  # 2D CAD Editor, Toolbar & Scale Calibration
│   │   │   ├── viewer3d/                  # R3F 3D House, Walkthrough, Robo & Tap Map
│   │   │   ├── furniture/                 # 12-item Room Furniture Catalog & 3D meshes
│   │   │   ├── generator/                 # 3BHK / 4BHK / 5BHK & Villa Plans Modal
│   │   │   ├── dashboard/                 # 2D Floor Plan Upload modal
│   │   │   ├── inspector/                 # Wall/Door/Window/Room/Roof inspector
│   │   │   ├── floors/                    # Multi-story switcher
│   │   │   ├── schedule/                  # Quantity takeoffs & zero-overlap audit
│   │   │   └── export/                    # GLB/OBJ/DXF/SVG/PDF/JSON exporter
│   │   ├── store/useFloorPlanStore.ts     # Zustand store + localStorage persistence
│   │   ├── utils/geometrySolver.ts        # Shared client zero-overlap & doorway pathfinder
│   │   ├── utils/proceduralTextures.ts    # Procedural PBR CanvasTextures
│   │   ├── utils/exporter.ts              # Client-side CAD/PDF/SVG/OBJ exporters
│   │   └── services/api.ts                # Backend REST client
│   ├── package.json
│   └── vite.config.ts
├── docs/
│   └── DEVELOPMENT_AND_REFERENCES.md      # Architecture spec, invariants & references
├── requirements.txt                       # Root Python dependencies for Vercel
├── vercel.json                            # Multi-service Vercel routing (/api/* & /*)
├── start.bat                              # Windows one-click launch
└── start.sh                               # Linux/macOS launch
```

---

## How to Run Locally

### Prerequisites
- **Python 3.11+**
- **Node.js 18+ & npm**

### 1. Install Dependencies
```bash
# Python backend dependencies
pip install -r requirements.txt

# Frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Run the App

#### Option A: One-Click Launch
- **Windows:** Double-click `start.bat` or run `.\start.bat`
- **macOS / Linux:** `bash start.sh`

#### Option B: Run Manually in Two Terminals

**Terminal 1 — FastAPI Backend (`http://localhost:8000`):**
```bash
python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```
- Swagger API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/v1/health`

**Terminal 2 — Vite React Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```
Open **http://localhost:5173/** in your browser.

---

## Testing & Production Verification

```bash
# Run Python backend unit, CV & zero-overlap geometry tests
python -m pytest backend/tests -v

# Type-check and build frontend production bundle
cd frontend
npm run build
```

---

## API Reference (Stateless & Vercel-Ready)

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/v1/health` | `GET` | Service health check |
| `/api/v1/analyze-upload` | `POST` | Stateless multipart 2D floor plan image → zero-overlap 3D model |
| `/api/v1/validate-geometry` | `POST` | Runs the zero-overlap solver on any model JSON |
| `/api/v1/house-presets` | `GET` | Returns 3BHK, 4BHK, 5BHK & Villa preset specifications |
| `/api/v1/generate-plan` | `POST` | Generates 3 zero-overlap candidate house variations |
| `/api/v1/export/glb` | `POST` | Streams binary `.glb` 3D model |
| `/api/v1/export/obj` | `POST` | Streams Wavefront `.obj` mesh |

---

## Vercel Deployment

The repository is pre-configured via [vercel.json](vercel.json) and [api/index.py](api/index.py):
- `/api/*` routes directly to the FastAPI Python serverless entrypoint (`api/index.py`).
- All other routes serve the built Vite React frontend (`frontend/dist`).
- Deploy directly by importing the `main` branch in Vercel (no extra build overrides needed).

---

## Documentation & References
See [docs/DEVELOPMENT_AND_REFERENCES.md](docs/DEVELOPMENT_AND_REFERENCES.md) for the full design specification, reference mappings, and zero-overlap mathematical invariants.
