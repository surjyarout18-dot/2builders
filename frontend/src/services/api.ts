import { ArchitecturalModel, OverlapReport, PromptTemplate } from '../types/architectural';
import { PROMPT_TEMPLATES } from '../data/presets';

const API_BASE = '/api/v1';

export async function analyzeUploadApi(
  file: File,
  scaleMetersPerPixel = 0.02,
  projectName = 'Converted Floor Plan House'
): Promise<ArchitecturalModel> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('scale_meters_per_pixel', String(scaleMetersPerPixel));
  formData.append('project_name', projectName);

  const res = await fetch(`${API_BASE}/analyze-upload`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    throw new Error(`Floor plan analysis failed (${res.status})`);
  }
  return res.json();
}

export async function validateGeometryApi(
  model: ArchitecturalModel
): Promise<{ model: ArchitecturalModel; overlap_report: OverlapReport }> {
  const res = await fetch(`${API_BASE}/validate-geometry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(model),
  });
  if (!res.ok) throw new Error('Geometry validation failed');
  return res.json();
}

export async function fetchPromptTemplatesApi(): Promise<PromptTemplate[]> {
  try {
    const res = await fetch(`${API_BASE}/prompt-templates`);
    if (!res.ok) return PROMPT_TEMPLATES;
    const data = await res.json();
    return data.templates || PROMPT_TEMPLATES;
  } catch {
    return PROMPT_TEMPLATES;
  }
}

export interface GeneratePlanParams {
  prompt: string;
  target_area_sqm: number;
  bedrooms_count: number;
  bathrooms_count: number;
  floors_count: number;
  style: string;
  roof_type: string;
}

export async function generatePlanCandidatesApi(
  params: GeneratePlanParams
): Promise<{ count: number; candidates: ArchitecturalModel[] }> {
  const res = await fetch(`${API_BASE}/generate-plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error('Plan generation failed');
  return res.json();
}

export async function exportGlbApi(model: ArchitecturalModel): Promise<Blob> {
  const res = await fetch(`${API_BASE}/export/glb`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(model),
  });
  if (!res.ok) throw new Error('GLB export failed');
  return res.blob();
}

export async function exportObjApi(model: ArchitecturalModel): Promise<string> {
  const res = await fetch(`${API_BASE}/export/obj`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(model),
  });
  if (!res.ok) throw new Error('OBJ export failed');
  return res.text();
}
