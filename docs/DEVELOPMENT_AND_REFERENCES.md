# 2builders — Development Plan, Architecture & References

> **Mission:** Convert any 2D floor plan (uploaded sketch/image/PDF, prompt-generated layout, or interactive 2D CAD drawing) into an accurate, watertight, **zero-overlap** realistic 3D house model — deployable seamlessly on **Vercel**.

---

## 1. Reference Analysis & Design Synthesis

### Reference A: Tiiny Host — Property Explorer
- **Source:** [Property Explorer (`3d-house-plan.tiiny.co`)](https://3d-house-plan.tiiny.co/)
- **Key UX & 3D Visualization Patterns Adopted:**
  1. **Interactive Property Explorer Mode:** Orbitable 3D house model with instant **Dollhouse Cutaway** (clipped wall heights to inspect room layouts) vs **Full-Height Exterior** vs **Roof On/Off** toggles.
  2. **Room-by-Room Spatial Explorer:** Clickable room directory and quick-jump room pills showing room type, net floor area ($\text{m}^2$ / $\text{sq ft}$), approximate dimensions, and smooth camera focus transitions.
  3. **Multi-Floor Level Switching:** Isolated floor inspection or full stacked multi-story house view with connecting staircases.
  4. **Atmospheric Lighting Modes:** Daylight, Golden Hour, and Night Interior modes with soft shadows and warm interior room lighting.
  5. **First-Person Walkthrough:** Eye-level WASD + mouse-look navigation inside the generated house, paired with an interactive 2D radar minimap.

### Reference B: OpenArt — 15 AI Prompts for 2D, 3D & House Plans
- **Source:** [Floor Plan Prompts: 15 AI Prompts for 2D, 3D & House Plans](https://openart.ai/blog/midjourney-prompts-for-floor-plan/)
- **Key Prompt Engineering & Layout Patterns Adopted:**
  1. **2D Architectural Floor Plan Prompts (Top-Down Orthographic):** Emphasize flat orthographic view, wall thickness, door swing arcs, labeled rooms with dimensions, north arrow, and `--no perspective view`.
  2. **3D Cutaway Floor Plan Prompts (Isometric Dollhouse):** 45° aerial cutaway cross-section, furnished interiors, hardwood/tile material textures, soft realistic lighting, and architectural visualization cues.
  3. **Comprehensive House & Site Plan Prompts:** Multi-level residential concepts, exterior materials, roof geometry, setbacks, driveway, and garden landscaping.
  4. **Built-in AI Prompt Studio & Parametric Solver:** All 15 curated archetypes are integrated directly into 2builders so users can both:
     - Generate an editable, dimensionally accurate, zero-overlap 2D + 3D house model immediately inside the studio, and
     - Copy/export tailored AI prompts for external image generators (Midjourney / OpenArt / SDXL) and re-import the resulting 2D plan image back into 2builders for 3D conversion.

---

## 2. Core Engineering Guarantee: Strict Zero-Overlap Geometry

A primary failure mode in 2D-to-3D floor plan builders is overlapping geometry (Z-fighting walls, intersecting corner blocks, overlapping doors/windows, colliding furniture, and overlapping floor slabs). **2builders enforces a shared Zero-Overlap Solver across both the Python backend (`overlap_solver.py`) and TypeScript frontend (`geometrySolver.ts`):**

| Element Pair | Invariant Enforced | Resolution Strategy |
|---|---|---|
| **Wall ↔ Wall (Collinear)** | No duplicate or overlapping parallel wall segments | Merge segments within angle `< 3°` and perpendicular offset `< 0.6 × max_thickness` |
| **Wall ↔ Wall (X-Crossing)** | No walls passing straight through each other | Split subordinate wall at intersection point into two T-junction segments |
| **Wall ↔ Wall (L-Corner & T-Junction)** | Zero shared corner volume / zero Z-fighting | Dominant wall runs full length (`exterior > interior`, then longer wall); subordinate wall trims back by `dominant.thickness / 2` |
| **Door / Window ↔ Wall Corners** | Openings never cut into corner/T-junction trim zones | Clamp opening center `s` within `[trimStart + margin, wallLen - trimEnd - margin]` (`margin = 0.08m`) |
| **Door / Window ↔ Door / Window** | No overlapping openings on the same wall | Sort intervals `[s - w/2, s + w/2]` along host wall; enforce minimum `0.06m` jamb pier gap; block invalid manual placement or auto-pack during CV/AI generation |
| **Door Swing ↔ Walls & Furniture** | Clearance awareness in 2D & 3D | Render door swing arcs in 2D; flag/prevent furniture placement inside door swing clearances or wall footprints |
| **Room ↔ Room** | Non-overlapping floor slabs | Validate/resolve floor polygons with Shapely difference/union so slabs never Z-fight |
| **Furniture ↔ Walls & Furniture** | Non-intersecting oriented bounding boxes (OBBs) | Separating Axis Theorem (SAT) 2D OBB collision checks against walls and other items |

---

## 3. Feature Architecture

### 3.1 Input & Creation Workflows
1. **Upload 2D Floor Plan (PNG, JPG, WEBP):**
   - OpenCV preprocessing (bilateral denoising, adaptive thresholding, deskewing).
   - Morphological horizontal/vertical/diagonal wall extraction + Hough line vectorization + collinear merge + endpoint snapping.
   - Door swing arc & window mullion opening detection with non-overlapping wall-interval assignment.
   - Shapely closed-loop room polygon discovery & semantic room naming.
   - Interactive **2-Point Scale Calibration** tool (`Scale = Real Meters / Pixel Distance`) with underlay trace visibility toggle.
2. **2D CAD Floor Plan Editor:**
   - Dark precision CAD grid (`0.25m` snap toggleable, `10%–1000%` zoom, pan).
   - Tools: **Select/Drag**, **Draw Wall**, **Box Room** (4 non-overlapping mitered walls + floor room), **Add Door** (snap to wall, flip swing), **Add Window** (snap to wall), **Add Stair**, **Add Column**, **Measure**, **Calibrate**.
   - Live collision highlighting if an opening or furniture piece would overlap an existing element.
   - Multi-level Undo/Redo and named revision checkpoints.
3. **AI Prompt Studio & House Plan Generator:**
   - Guided 15-template library (2D Plans, 3D Cutaways, Full House & Site Plans) inspired by the OpenArt floor plan prompt guide.
   - Configurable parameters (plot width/depth, target area, bedrooms, bathrooms, architectural style, roof type, orientation).
   - Generates 3 conflict-free candidate house layouts with room area schedules + copyable Midjourney/OpenArt prompts.

### 3.2 Realistic 3D House Model & Property Explorer
1. **Procedural PBR Canvas Textures (Zero External Asset Dependencies):**
   - Procedurally synthesized diffuse & bump maps for Oak Hardwood, Herringbone Parquet, Carrara Marble, Slate Tile, Concrete, Brick, Timber Siding, and Stucco Plaster.
2. **Detailed Parametric 3D Components:**
   - **Walls:** Watertight segmented wall blocks (left pier, right pier, window sill, lintel header) with corner/T-junction trims and distinct exterior/interior face styling.
   - **Doors & Windows:** Timber/aluminum frames, glass panes with physical opacity/reflectivity, door leaf angled slightly open or closed, metallic handles, and sills.
   - **Roofs:** Gable, Hip, Shed, and Flat parapet roofs with overhang eaves and ridge caps.
   - **Stairs & Columns:** Multi-tread staircases with stringers/handrails and cylindrical/square architectural columns.
   - **Furnished Interiors:** Detailed procedural 3D furniture across Living, Bedroom, Kitchen, Dining, Bath, Office, and Outdoor categories.
   - **Site & Landscape:** Lawn plot, driveway, entry pathway, boundary curb, and stylized trees/shrubs.
3. **Camera & Exploration Modes:**
   - **Split 2D + 3D**, **2D Editor**, **3D Property Explorer**, and **First-Person Walkthrough (WASD + Mouse Look + Minimap)**.
   - **Camera Presets:** Isometric, Top-Down Orthographic, Front Elevation, Back, Left/Right, plus click-any-room smooth focus.
   - **Lighting Presets:** Morning, Midday Studio, Golden Hour, and Night (warm interior ceiling lights + illuminated windows).

### 3.3 Schedules, Takeoffs & Free Exports
- **Live Property Schedule:** Room-by-room area breakdown ($\text{m}^2$ & $\text{sq ft}$), wall linear meters, net wall surface area, and door/window schedule.
- **Unwatermarked Exports:** Binary **`.glb`**, Wavefront **`.obj`**, AutoCAD **`.dxf`**, Vector **`.svg`**, Project **`.json`**, and Specification **`.pdf`**.

---

## 4. Vercel Deployment Architecture

```
2builders/
├── api/
│   └── index.py               # Vercel Python Serverless entrypoint wrapping FastAPI
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app, CORS, router mounting
│   │   ├── schemas.py         # Canonical Pydantic architectural data models
│   │   ├── api/endpoints.py   # Stateless CV analysis, plan generation, validation & export APIs
│   │   ├── ai_engine/         # OpenCV preprocessing, wall/opening/room detectors & layout solver
│   │   └── geometry_engine/   # Zero-overlap solver, 3D mesh generator, GLB/OBJ/roof exporters
│   └── tests/                 # Pytest unit & integration tests (including strict overlap invariants)
├── frontend/
│   ├── src/                   # React + TypeScript + Three.js / R3F + Zustand + Tailwind app
│   ├── package.json
│   └── vite.config.ts         # Local dev proxy (/api -> localhost:8000)
├── docs/
│   └── DEVELOPMENT_AND_REFERENCES.md
├── requirements.txt           # Root Python deps for Vercel serverless builder
└── vercel.json                # Multi-service routing: /api/* -> FastAPI, /* -> Vite frontend
```

### Stateless Vercel Serverless Design
Because Vercel Python functions are stateless across HTTP invocations, all primary 2builders endpoints support **stateless one-shot execution**:
- `POST /api/v1/analyze-upload`: accepts `multipart/form-data` image + `scale_meters_per_pixel` and immediately returns the validated, zero-overlap `ArchitecturalModel`.
- `POST /api/v1/validate-geometry`: accepts an `ArchitecturalModel` JSON payload and returns the conflict-free cleaned model + overlap diagnostics.
- `POST /api/v1/generate-plan`: returns 3 conflict-free candidate house plans + AI prompt templates.
- `POST /api/v1/export/glb` and `POST /api/v1/export/obj`: accept `ArchitecturalModel` JSON directly and stream the 3D binary/mesh file.

Stateful `/api/v1/projects/*` routes remain available for local development alongside automatic client-side `localStorage` persistence and client-side fallbacks.
