"""Parametric 3D roof geometry generator (gable, hip, shed, flat)."""
import math
from typing import Dict, Any, List
from backend.app.schemas import FloorSchema, RoofSchema


def generate_roof_mesh(top_floor: FloorSchema, roof: RoofSchema) -> Dict[str, Any]:
    """Generates triangular roof faces sitting cleanly atop the top floor's exterior envelope."""
    pts = []
    for w in top_floor.walls:
        pts.extend([(w.start.x, w.start.z), (w.end.x, w.end.z)])
    if not pts:
        return {"vertices": [], "normals": [], "uvs": [], "indices": []}

    min_x = min(p[0] for p in pts) - roof.overhang
    max_x = max(p[0] for p in pts) + roof.overhang
    min_z = min(p[1] for p in pts) - roof.overhang
    max_z = max(p[1] for p in pts) + roof.overhang

    base_y = top_floor.elevation + top_floor.height
    span_x = max_x - min_x
    span_z = max_z - min_z
    pitch_rad = math.radians(max(5.0, min(45.0, roof.pitch)))

    vertices: List[List[float]] = []
    normals: List[List[float]] = []
    uvs: List[List[float]] = []
    indices: List[int] = []

    def add_tri(a, b, c):
        ab = [b[i] - a[i] for i in range(3)]
        ac = [c[i] - a[i] for i in range(3)]
        n = [
            ab[1] * ac[2] - ab[2] * ac[1],
            ab[2] * ac[0] - ab[0] * ac[2],
            ab[0] * ac[1] - ab[1] * ac[0],
        ]
        mag = math.sqrt(sum(v * v for v in n)) or 1.0
        n = [v / mag for v in n]
        if n[1] < 0:
            b, c = c, b
            n = [-v for v in n]
        base = len(vertices)
        vertices.extend([a, b, c])
        normals.extend([n, n, n])
        uvs.extend([[0.0, 0.0], [1.0, 0.0], [0.5, 1.0]])
        indices.extend([base, base + 1, base + 2])

    c0 = [min_x, base_y, min_z]
    c1 = [max_x, base_y, min_z]
    c2 = [max_x, base_y, max_z]
    c3 = [min_x, base_y, max_z]

    if roof.roof_type == "flat":
        top_y = base_y + roof.thickness
        t0 = [min_x, top_y, min_z]
        t1 = [max_x, top_y, min_z]
        t2 = [max_x, top_y, max_z]
        t3 = [min_x, top_y, max_z]
        add_tri(t0, t2, t1)
        add_tri(t0, t3, t2)
    elif roof.roof_type == "shed":
        high_y = base_y + math.tan(pitch_rad) * span_z
        h0 = [min_x, high_y, min_z]
        h1 = [max_x, high_y, min_z]
        add_tri(h0, c2, h1)
        add_tri(h0, c3, c2)
    elif roof.roof_type == "hip":
        ridge_inset = min(span_x, span_z) * 0.45
        peak_y = base_y + math.tan(pitch_rad) * (min(span_x, span_z) * 0.5)
        if span_x >= span_z:
            r_l = [min_x + ridge_inset, peak_y, (min_z + max_z) / 2.0]
            r_r = [max_x - ridge_inset, peak_y, (min_z + max_z) / 2.0]
            add_tri(c0, r_l, r_r)
            add_tri(c0, r_r, c1)
            add_tri(c3, c2, r_r)
            add_tri(c3, r_r, r_l)
            add_tri(c0, c3, r_l)
            add_tri(c1, r_r, c2)
        else:
            r_t = [(min_x + max_x) / 2.0, peak_y, min_z + ridge_inset]
            r_b = [(min_x + max_x) / 2.0, peak_y, max_z - ridge_inset]
            add_tri(c0, c3, r_b)
            add_tri(c0, r_b, r_t)
            add_tri(c1, r_t, r_b)
            add_tri(c1, r_b, c2)
            add_tri(c0, r_t, c1)
            add_tri(c3, c2, r_b)
    else:  # gable
        if span_x >= span_z:
            peak_y = base_y + math.tan(pitch_rad) * (span_z / 2.0)
            r_l = [min_x, peak_y, (min_z + max_z) / 2.0]
            r_r = [max_x, peak_y, (min_z + max_z) / 2.0]
            add_tri(c0, r_l, r_r)
            add_tri(c0, r_r, c1)
            add_tri(c3, c2, r_r)
            add_tri(c3, r_r, r_l)
        else:
            peak_y = base_y + math.tan(pitch_rad) * (span_x / 2.0)
            r_t = [(min_x + max_x) / 2.0, peak_y, min_z]
            r_b = [(min_x + max_x) / 2.0, peak_y, max_z]
            add_tri(c0, c3, r_b)
            add_tri(c0, r_b, r_t)
            add_tri(c1, r_t, r_b)
            add_tri(c1, r_b, c2)

    return {"vertices": vertices, "normals": normals, "uvs": uvs, "indices": indices}
