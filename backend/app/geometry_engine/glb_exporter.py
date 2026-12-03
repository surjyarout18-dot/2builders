"""Pure-Python binary glTF (.glb) and Wavefront (.obj) exporter for 2builders."""
import json
import struct
from typing import Dict, Any, List
from backend.app.schemas import ArchitecturalModel
from backend.app.geometry_engine.mesh_generator import MeshGenerator
from backend.app.geometry_engine.roof_generator import generate_roof_mesh


def _append_mesh_to_buffers(
    mesh: Dict[str, Any],
    all_positions: List[float],
    all_normals: List[float],
    all_indices: List[int],
) -> None:
    verts = mesh.get("vertices", [])
    norms = mesh.get("normals", [])
    inds = mesh.get("indices", [])
    if not verts or not inds:
        return
    base_vertex = len(all_positions) // 3
    for v in verts:
        all_positions.extend([float(v[0]), float(v[1]), float(v[2])])
    for n in norms:
        all_normals.extend([float(n[0]), float(n[1]), float(n[2])])
    for idx in inds:
        all_indices.append(base_vertex + int(idx))


def export_model_to_glb(model: ArchitecturalModel) -> bytes:
    """Exports an ArchitecturalModel to binary glTF 2.0 (.glb) in memory."""
    gen = MeshGenerator()
    positions: List[float] = []
    normals: List[float] = []
    indices: List[int] = []

    for floor in model.floors:
        for wall in floor.walls:
            m = gen.generate_wall_mesh(wall, floor.doors, floor.windows, floor.walls, floor.elevation)
            _append_mesh_to_buffers(m, positions, normals, indices)
        for room in floor.rooms:
            rm = gen.generate_room_floor_mesh(room, floor.elevation)
            _append_mesh_to_buffers(rm, positions, normals, indices)

    if model.building.roof.visible and model.floors:
        roof_m = generate_roof_mesh(model.floors[-1], model.building.roof)
        _append_mesh_to_buffers(roof_m, positions, normals, indices)

    if not positions or not indices:
        positions = [0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0]
        normals = [0.0, 1.0, 0.0] * 3
        indices = [0, 1, 2]

    vertex_count = len(positions) // 3
    xs = positions[0::3]
    ys = positions[1::3]
    zs = positions[2::3]
    pos_min = [min(xs), min(ys), min(zs)]
    pos_max = [max(xs), max(ys), max(zs)]

    pos_bytes = struct.pack(f"<{len(positions)}f", *positions)
    norm_bytes = struct.pack(f"<{len(normals)}f", *normals)
    idx_bytes = struct.pack(f"<{len(indices)}I", *indices)

    bin_blob = pos_bytes + norm_bytes + idx_bytes
    while len(bin_blob) % 4 != 0:
        bin_blob += b"\x00"

    gltf = {
        "asset": {"version": "2.0", "generator": "2builders GLB Exporter"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": model.name}],
        "meshes": [
            {
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1},
                        "indices": 2,
                        "material": 0,
                    }
                ]
            }
        ],
        "materials": [
            {
                "name": "ArchitecturalDefault",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [0.92, 0.94, 0.96, 1.0],
                    "metallicFactor": 0.05,
                    "roughnessFactor": 0.78,
                },
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": 0, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": len(pos_bytes), "byteLength": len(norm_bytes), "target": 34962},
            {
                "buffer": 0,
                "byteOffset": len(pos_bytes) + len(norm_bytes),
                "byteLength": len(idx_bytes),
                "target": 34963,
            },
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": vertex_count,
                "type": "VEC3",
                "min": pos_min,
                "max": pos_max,
            },
            {"bufferView": 1, "componentType": 5126, "count": vertex_count, "type": "VEC3"},
            {"bufferView": 2, "componentType": 5125, "count": len(indices), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    return header + json_chunk + bin_chunk


def export_model_to_obj(model: ArchitecturalModel) -> str:
    """Exports an ArchitecturalModel to Wavefront OBJ format."""
    gen = MeshGenerator()
    lines: List[str] = [f"# 2builders Export: {model.name}"]
    v_offset = 1

    for floor in model.floors:
        lines.append(f"g {floor.id}")
        for wall in floor.walls:
            m = gen.generate_wall_mesh(wall, floor.doors, floor.windows, floor.walls, floor.elevation)
            verts = m["vertices"]
            inds = m["indices"]
            if not verts:
                continue
            lines.append(f"o {wall.id}")
            for v in verts:
                lines.append(f"v {v[0]:.4f} {v[1]:.4f} {v[2]:.4f}")
            for i in range(0, len(inds), 3):
                a, b, c = inds[i] + v_offset, inds[i + 1] + v_offset, inds[i + 2] + v_offset
                lines.append(f"f {a} {b} {c}")
            v_offset += len(verts)

        for room in floor.rooms:
            rm = gen.generate_room_floor_mesh(room, floor.elevation)
            verts = rm["vertices"]
            inds = rm["indices"]
            if not verts:
                continue
            lines.append(f"o {room.id}")
            for v in verts:
                lines.append(f"v {v[0]:.4f} {v[1]:.4f} {v[2]:.4f}")
            for i in range(0, len(inds), 3):
                a, b, c = inds[i] + v_offset, inds[i + 1] + v_offset, inds[i + 2] + v_offset
                lines.append(f"f {a} {b} {c}")
            v_offset += len(verts)

    return "\n".join(lines) + "\n"
