import { ArchitecturalModel, PromptTemplate } from '../types/architectural';

export const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: '2d_modern_1br',
    category: '2D Floor Plan',
    title: 'Modern 1-Bedroom Apartment',
    bedrooms: 1,
    bathrooms: 1,
    area_sqm: 68,
    roof_type: 'flat',
    prompt:
      'Detailed 2D architectural floor plan of a modern 1-bedroom apartment, top-down orthographic view, clean black lines on white background, rooms clearly labeled with dimensions, wall thickness, door swings, north arrow --no perspective view',
  },
  {
    id: '2d_family_3br',
    category: '2D Floor Plan',
    title: 'Contemporary 3-Bedroom Family Home',
    bedrooms: 3,
    bathrooms: 2,
    area_sqm: 135,
    roof_type: 'gable',
    prompt:
      'Technical 2D architectural floor plan of a 3-bedroom 2-bath single-story family home, flat top-down orthographic blueprint, labeled living room, kitchen, master suite, crisp CAD lineweights, door swing arcs --no perspective view',
  },
  {
    id: '2d_tiny_house',
    category: '2D Floor Plan',
    title: 'Efficient Tiny House Plan',
    bedrooms: 1,
    bathrooms: 1,
    area_sqm: 42,
    roof_type: 'shed',
    prompt:
      'Tiny house 2D floor plan layout, efficient space utilization, compact kitchen, bathroom, sleeping zone, clean orthographic drawing with dimension scale bar --no 3d render',
  },
  {
    id: '2d_studio_loft',
    category: '2D Floor Plan',
    title: 'Open-Concept Studio Loft',
    bedrooms: 1,
    bathrooms: 1,
    area_sqm: 58,
    roof_type: 'flat',
    prompt:
      'Minimalist 2D floor plan of an open-plan studio loft with kitchen island, study nook, and bathroom, top-down CAD drawing, crisp black walls on white --no perspective view',
  },
  {
    id: '2d_courtyard_lshape',
    category: '2D Floor Plan',
    title: 'L-Shaped Courtyard Residence',
    bedrooms: 3,
    bathrooms: 2,
    area_sqm: 152,
    roof_type: 'hip',
    prompt:
      '2D architectural blueprint of an L-shaped courtyard home separating social living wing from private bedroom wing, orthographic top-down view with dimensions and door swings --no perspective view',
  },
  {
    id: '3d_cutaway_villa',
    category: '3D Cutaway Plan',
    title: 'Luxury Cutaway Family Villa',
    bedrooms: 3,
    bathrooms: 2,
    area_sqm: 148,
    roof_type: 'gable',
    prompt:
      '3D architectural floor plan, cutaway isometric view at 45 degrees of a contemporary family home, hardwood oak floors, fully furnished living room and kitchen, soft realistic sunlight shadows --ar 16:9',
  },
  {
    id: '3d_scandi_cabin',
    category: '3D Cutaway Plan',
    title: 'Scandinavian Timber House',
    bedrooms: 2,
    bathrooms: 1,
    area_sqm: 96,
    roof_type: 'gable',
    prompt:
      '3D dollhouse cutaway floor plan of a Scandinavian minimalist timber house, warm oak flooring, chalk-white walls, cozy furnishings, soft morning shadows --ar 16:9',
  },
  {
    id: '3d_urban_loft',
    category: '3D Cutaway Plan',
    title: 'Urban Industrial Penthouse',
    bedrooms: 2,
    bathrooms: 2,
    area_sqm: 115,
    roof_type: 'flat',
    prompt:
      '3D cutaway floor plan of an industrial urban residence, polished concrete floors, dark steel window frames, open kitchen and lounge, architectural visualization --ar 16:9',
  },
  {
    id: '3d_mediterranean',
    category: '3D Cutaway Plan',
    title: 'Mediterranean Courtyard Home',
    bedrooms: 3,
    bathrooms: 2,
    area_sqm: 160,
    roof_type: 'hip',
    prompt:
      '3D isometric cutaway floor plan of a Mediterranean villa, warm stucco walls, travertine marble tile, bright airy rooms with arched entryways and patio --ar 16:9',
  },
  {
    id: '3d_midcentury',
    category: '3D Cutaway Plan',
    title: 'Mid-Century Modern Bungalow',
    bedrooms: 2,
    bathrooms: 2,
    area_sqm: 118,
    roof_type: 'shed',
    prompt:
      '3D cutaway floor plan of a mid-century modern bungalow, large floor-to-ceiling windows, herringbone parquet flooring, clean geometric room layout --ar 16:9',
  },
  {
    id: 'house_two_story',
    category: 'House & Site Plan',
    title: '2-Story Suburban Craftsman',
    bedrooms: 4,
    bathrooms: 3,
    area_sqm: 195,
    roof_type: 'gable',
    prompt:
      'Comprehensive multi-level residential house plan, 2-story modern craftsman home with driveway, front porch, and garden setback, clean architectural presentation --ar 3:2',
  },
  {
    id: 'house_farmhouse',
    category: 'House & Site Plan',
    title: 'Modern Gable Farmhouse',
    bedrooms: 3,
    bathrooms: 2,
    area_sqm: 155,
    roof_type: 'gable',
    prompt:
      'Modern farmhouse house plan with pitched gable roof, wraparound porch, open great room, and private bedroom wing, clean site layout --ar 3:2',
  },
  {
    id: 'house_townhouse',
    category: 'House & Site Plan',
    title: 'Compact 2-Story Townhouse',
    bedrooms: 3,
    bathrooms: 2,
    area_sqm: 130,
    roof_type: 'flat',
    prompt:
      'Narrow-lot 2-story modern townhouse architectural plan, living and kitchen on ground floor, bedrooms upstairs, crisp architectural section --ar 3:2',
  },
  {
    id: 'house_ranch',
    category: 'House & Site Plan',
    title: 'Accessible Single-Level Ranch',
    bedrooms: 3,
    bathrooms: 2,
    area_sqm: 140,
    roof_type: 'hip',
    prompt:
      'Single-level accessible ranch house plan, wide hallways, step-free entry, central living hall and split bedrooms, residential architecture --ar 3:2',
  },
  {
    id: 'house_duplex',
    category: 'House & Site Plan',
    title: 'Contemporary Double-Height Villa',
    bedrooms: 4,
    bathrooms: 3,
    area_sqm: 210,
    roof_type: 'shed',
    prompt:
      'Contemporary two-level architectural villa with shed roof, open-plan ground floor, upper master suite, landscaped garden plot --ar 3:2',
  },
];

export function createSampleHouse(kind: 'villa' | 'duplex' | 'studio'): ArchitecturalModel {
  if (kind === 'studio') {
    return {
      schema_version: '2.0',
      project_id: 'sample_studio',
      name: 'Open-Plan Studio House',
      units: 'meters',
      unit_system: 'metric',
      building: {
        total_floors: 1,
        default_height: 2.8,
        units: 'meters',
        roof: { roof_type: 'shed', pitch: 15, overhang: 0.4, thickness: 0.16, material: 'slate_shingle', visible: false },
        site: { plot_width: 16, plot_depth: 18, has_driveway: true, has_garden: true, has_boundary_wall: true },
      },
      calibration: { pixel_distance: 100, real_meters: 2, meters_per_pixel: 0.02, is_calibrated: true },
      checkpoints: [],
      floors: [
        {
          id: 'floor_0',
          name: 'Ground Floor',
          level: 0,
          elevation: 0,
          height: 2.8,
          walls: [
            { id: 'w1', floor_id: 'floor_0', start: { x: 0, z: 0 }, end: { x: 8, z: 0 }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: 'timber_cladding', material_int: 'drywall_warm' },
            { id: 'w2', floor_id: 'floor_0', start: { x: 8, z: 0 }, end: { x: 8, z: 6.5 }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: 'timber_cladding', material_int: 'drywall_warm' },
            { id: 'w3', floor_id: 'floor_0', start: { x: 8, z: 6.5 }, end: { x: 0, z: 6.5 }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: 'timber_cladding', material_int: 'drywall_warm' },
            { id: 'w4', floor_id: 'floor_0', start: { x: 0, z: 6.5 }, end: { x: 0, z: 0 }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: 'timber_cladding', material_int: 'drywall_warm' },
            { id: 'w5', floor_id: 'floor_0', start: { x: 0, z: 4.0 }, end: { x: 2.8, z: 4.0 }, thickness: 0.14, height: 2.8, wall_type: 'interior' },
            { id: 'w6', floor_id: 'floor_0', start: { x: 2.8, z: 4.0 }, end: { x: 2.8, z: 6.5 }, thickness: 0.14, height: 2.8, wall_type: 'interior' },
          ],
          doors: [
            { id: 'd1', floor_id: 'floor_0', wall_id: 'w3', position: { x: 5.2, z: 6.5 }, width: 1.0, height: 2.1, swing_direction: 'left', door_type: 'single' },
            { id: 'd2', floor_id: 'floor_0', wall_id: 'w5', position: { x: 1.6, z: 4.0 }, width: 0.8, height: 2.1, swing_direction: 'left', door_type: 'single' },
          ],
          windows: [
            { id: 'win1', floor_id: 'floor_0', wall_id: 'w1', position: { x: 4.0, z: 0 }, width: 2.2, height: 1.4, sill_height: 0.8, window_type: 'picture' },
            { id: 'win2', floor_id: 'floor_0', wall_id: 'w2', position: { x: 8.0, z: 3.2 }, width: 1.6, height: 1.4, sill_height: 0.8, window_type: 'casement' },
          ],
          rooms: [
            {
              id: 'rm_studio',
              floor_id: 'floor_0',
              name: 'Open Studio & Kitchen',
              room_type: 'living',
              area_sqm: 45.0,
              area_sqft: 484.4,
              polygon: [
                { x: 0, z: 0 }, { x: 8, z: 0 }, { x: 8, z: 6.5 }, { x: 2.8, z: 6.5 }, { x: 2.8, z: 4.0 }, { x: 0, z: 4.0 },
              ],
              floor_material: 'hardwood_oak',
              wall_color: '#F8FAFC',
            },
            {
              id: 'rm_bath',
              floor_id: 'floor_0',
              name: 'Bathroom',
              room_type: 'bathroom',
              area_sqm: 7.0,
              area_sqft: 75.3,
              polygon: [{ x: 0, z: 4.0 }, { x: 2.8, z: 4.0 }, { x: 2.8, z: 6.5 }, { x: 0, z: 6.5 }],
              floor_material: 'tile_marble',
              wall_color: '#F8FAFC',
            },
          ],
          furniture: [
            { id: 'f1', floor_id: 'floor_0', name: 'Lounge Sofa', category: 'living', preset: 'sofa_3seat', position: { x: 2.0, z: 1.8 }, rotation_y: 0, width: 2.0, depth: 0.9, height: 0.8, color: '#3B82F6' },
            { id: 'f2', floor_id: 'floor_0', name: 'Studio Bed', category: 'bedroom', preset: 'queen_bed', position: { x: 6.2, z: 2.2 }, rotation_y: 0, width: 1.6, depth: 2.0, height: 0.9, color: '#E2E8F0' },
          ],
          stairs: [],
          columns: [],
        },
      ],
    };
  }

  const baseVilla: ArchitecturalModel = {
    schema_version: '2.0',
    project_id: kind === 'duplex' ? 'sample_duplex' : 'sample_villa',
    name: kind === 'duplex' ? 'Two-Story Courtyard House' : 'Modern 2-Bedroom Residence',
    units: 'meters',
    unit_system: 'metric',
    building: {
      total_floors: kind === 'duplex' ? 2 : 1,
      default_height: 2.8,
      units: 'meters',
      roof: { roof_type: 'gable', pitch: 24, overhang: 0.45, thickness: 0.16, material: 'slate_shingle', visible: false },
      site: { plot_width: 20, plot_depth: 22, has_driveway: true, has_garden: true, has_boundary_wall: true },
    },
    calibration: { pixel_distance: 100, real_meters: 2, meters_per_pixel: 0.02, is_calibrated: true },
    checkpoints: [],
    floors: [
      {
        id: 'floor_0',
        name: 'Ground Floor',
        level: 0,
        elevation: 0,
        height: 2.8,
        walls: [
          { id: 'w_n', floor_id: 'floor_0', start: { x: 0, z: 0 }, end: { x: 10, z: 0 }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: 'stucco_white', material_int: 'drywall_warm' },
          { id: 'w_e', floor_id: 'floor_0', start: { x: 10, z: 0 }, end: { x: 10, z: 8 }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: 'stucco_white', material_int: 'drywall_warm' },
          { id: 'w_s', floor_id: 'floor_0', start: { x: 10, z: 8 }, end: { x: 0, z: 8 }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: 'stucco_white', material_int: 'drywall_warm' },
          { id: 'w_w', floor_id: 'floor_0', start: { x: 0, z: 8 }, end: { x: 0, z: 0 }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: 'stucco_white', material_int: 'drywall_warm' },
          { id: 'w_spine', floor_id: 'floor_0', start: { x: 5.5, z: 0 }, end: { x: 5.5, z: 8 }, thickness: 0.15, height: 2.8, wall_type: 'interior' },
          { id: 'w_wing', floor_id: 'floor_0', start: { x: 5.5, z: 4.0 }, end: { x: 10, z: 4.0 }, thickness: 0.15, height: 2.8, wall_type: 'interior' },
          { id: 'w_bath_h', floor_id: 'floor_0', start: { x: 0, z: 5.2 }, end: { x: 3.0, z: 5.2 }, thickness: 0.14, height: 2.8, wall_type: 'interior' },
          { id: 'w_bath_v', floor_id: 'floor_0', start: { x: 3.0, z: 5.2 }, end: { x: 3.0, z: 8.0 }, thickness: 0.14, height: 2.8, wall_type: 'interior' },
        ],
        doors: [
          { id: 'd_entry', floor_id: 'floor_0', wall_id: 'w_s', position: { x: 4.2, z: 8.0 }, width: 1.0, height: 2.1, swing_direction: 'left', door_type: 'single' },
          { id: 'd_master', floor_id: 'floor_0', wall_id: 'w_spine', position: { x: 5.5, z: 2.0 }, width: 0.9, height: 2.1, swing_direction: 'left', door_type: 'single' },
          { id: 'd_bed2', floor_id: 'floor_0', wall_id: 'w_spine', position: { x: 5.5, z: 6.0 }, width: 0.9, height: 2.1, swing_direction: 'right', door_type: 'single' },
          { id: 'd_bath', floor_id: 'floor_0', wall_id: 'w_bath_h', position: { x: 1.6, z: 5.2 }, width: 0.8, height: 2.1, swing_direction: 'left', door_type: 'single' },
        ],
        windows: [
          { id: 'win_living', floor_id: 'floor_0', wall_id: 'w_w', position: { x: 0, z: 2.5 }, width: 1.8, height: 1.4, sill_height: 0.8, window_type: 'casement' },
          { id: 'win_kitchen', floor_id: 'floor_0', wall_id: 'w_n', position: { x: 2.8, z: 0 }, width: 1.6, height: 1.3, sill_height: 0.9, window_type: 'sliding' },
          { id: 'win_master', floor_id: 'floor_0', wall_id: 'w_n', position: { x: 7.8, z: 0 }, width: 1.6, height: 1.4, sill_height: 0.85, window_type: 'casement' },
          { id: 'win_bed2', floor_id: 'floor_0', wall_id: 'w_e', position: { x: 10, z: 6.0 }, width: 1.5, height: 1.4, sill_height: 0.85, window_type: 'casement' },
        ],
        rooms: [
          {
            id: 'rm_living',
            floor_id: 'floor_0',
            name: 'Living & Kitchen',
            room_type: 'living',
            area_sqm: 35.6,
            area_sqft: 383.2,
            polygon: [{ x: 0, z: 0 }, { x: 5.5, z: 0 }, { x: 5.5, z: 8 }, { x: 3.0, z: 8 }, { x: 3.0, z: 5.2 }, { x: 0, z: 5.2 }],
            floor_material: 'parquet_herringbone',
            wall_color: '#F8FAFC',
          },
          {
            id: 'rm_bath',
            floor_id: 'floor_0',
            name: 'Bathroom',
            room_type: 'bathroom',
            area_sqm: 8.4,
            area_sqft: 90.4,
            polygon: [{ x: 0, z: 5.2 }, { x: 3.0, z: 5.2 }, { x: 3.0, z: 8.0 }, { x: 0, z: 8.0 }],
            floor_material: 'tile_marble',
            wall_color: '#F8FAFC',
          },
          {
            id: 'rm_master',
            floor_id: 'floor_0',
            name: 'Master Suite',
            room_type: 'bedroom',
            area_sqm: 18.0,
            area_sqft: 193.8,
            polygon: [{ x: 5.5, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 4.0 }, { x: 5.5, z: 4.0 }],
            floor_material: 'hardwood_oak',
            wall_color: '#F8FAFC',
          },
          {
            id: 'rm_bed2',
            floor_id: 'floor_0',
            name: 'Guest Bedroom',
            room_type: 'bedroom',
            area_sqm: 18.0,
            area_sqft: 193.8,
            polygon: [{ x: 5.5, z: 4.0 }, { x: 10, z: 4.0 }, { x: 10, z: 8.0 }, { x: 5.5, z: 8.0 }],
            floor_material: 'carpet_plush',
            wall_color: '#F8FAFC',
          },
        ],
        furniture: [
          { id: 'f_sofa', floor_id: 'floor_0', name: 'Sectional Sofa', category: 'living', preset: 'sofa_3seat', position: { x: 2.1, z: 2.5 }, rotation_y: Math.PI / 2, width: 2.1, depth: 0.9, height: 0.82, color: '#3B82F6' },
          { id: 'f_dining', floor_id: 'floor_0', name: 'Dining Table', category: 'dining', preset: 'dining_table', position: { x: 3.8, z: 1.6 }, rotation_y: 0, width: 1.5, depth: 0.9, height: 0.76, color: '#92400E' },
          { id: 'f_kitchen', floor_id: 'floor_0', name: 'Kitchen Counter', category: 'kitchen', preset: 'kitchen_counter', position: { x: 1.6, z: 0.65 }, rotation_y: 0, width: 2.2, depth: 0.65, height: 0.9, color: '#E2E8F0' },
          { id: 'f_bed1', floor_id: 'floor_0', name: 'Master Bed', category: 'bedroom', preset: 'queen_bed', position: { x: 8.1, z: 2.0 }, rotation_y: Math.PI / 2, width: 1.65, depth: 2.05, height: 0.95, color: '#CBD5E1' },
          { id: 'f_bed2', floor_id: 'floor_0', name: 'Guest Bed', category: 'bedroom', preset: 'queen_bed', position: { x: 8.1, z: 6.0 }, rotation_y: Math.PI / 2, width: 1.5, depth: 2.0, height: 0.9, color: '#94A3B8' },
          { id: 'f_vanity', floor_id: 'floor_0', name: 'Bath Vanity', category: 'bathroom', preset: 'toilet_vanity', position: { x: 1.3, z: 7.3 }, rotation_y: 0, width: 1.1, depth: 0.55, height: 0.85, color: '#F1F5F9' },
        ],
        stairs: kind === 'duplex'
          ? [{ id: 'st_1', floor_id: 'floor_0', start: { x: 3.9, z: 3.4 }, end: { x: 5.1, z: 5.8 }, width: 1.0, height: 2.8, risers_count: 14, stair_type: 'straight' }]
          : [],
        columns: [
          { id: 'col_1', floor_id: 'floor_0', position: { x: 0.5, z: 8.8 }, radius_or_size: 0.24, height: 2.8, shape: 'square' },
          { id: 'col_2', floor_id: 'floor_0', position: { x: 5.0, z: 8.8 }, radius_or_size: 0.24, height: 2.8, shape: 'square' },
        ],
      },
    ],
  };

  if (kind === 'duplex') {
    baseVilla.floors.push({
      id: 'floor_1',
      name: 'First Floor',
      level: 1,
      elevation: 2.8,
      height: 2.7,
      walls: [
        { id: 'f1_n', floor_id: 'floor_1', start: { x: 0, z: 0 }, end: { x: 10, z: 0 }, thickness: 0.22, height: 2.7, wall_type: 'exterior', material_ext: 'stucco_white' },
        { id: 'f1_e', floor_id: 'floor_1', start: { x: 10, z: 0 }, end: { x: 10, z: 8 }, thickness: 0.22, height: 2.7, wall_type: 'exterior', material_ext: 'stucco_white' },
        { id: 'f1_s', floor_id: 'floor_1', start: { x: 10, z: 8 }, end: { x: 0, z: 8 }, thickness: 0.22, height: 2.7, wall_type: 'exterior', material_ext: 'stucco_white' },
        { id: 'f1_w', floor_id: 'floor_1', start: { x: 0, z: 8 }, end: { x: 0, z: 0 }, thickness: 0.22, height: 2.7, wall_type: 'exterior', material_ext: 'stucco_white' },
        { id: 'f1_div', floor_id: 'floor_1', start: { x: 5.5, z: 0 }, end: { x: 5.5, z: 8 }, thickness: 0.14, height: 2.7, wall_type: 'interior' },
      ],
      doors: [
        { id: 'f1_d1', floor_id: 'floor_1', wall_id: 'f1_div', position: { x: 5.5, z: 3.5 }, width: 0.9, height: 2.1, swing_direction: 'left', door_type: 'single' },
      ],
      windows: [
        { id: 'f1_win1', floor_id: 'floor_1', wall_id: 'f1_w', position: { x: 0, z: 4.0 }, width: 1.8, height: 1.4, sill_height: 0.85, window_type: 'casement' },
        { id: 'f1_win2', floor_id: 'floor_1', wall_id: 'f1_e', position: { x: 10, z: 4.0 }, width: 1.8, height: 1.4, sill_height: 0.85, window_type: 'casement' },
      ],
      rooms: [
        { id: 'f1_rm1', floor_id: 'floor_1', name: 'Upper Lounge', room_type: 'living', area_sqm: 44.0, area_sqft: 473.6, polygon: [{ x: 0, z: 0 }, { x: 5.5, z: 0 }, { x: 5.5, z: 8 }, { x: 0, z: 8 }], floor_material: 'hardwood_oak', wall_color: '#F8FAFC' },
        { id: 'f1_rm2', floor_id: 'floor_1', name: 'Upper Penthouse Suite', room_type: 'bedroom', area_sqm: 36.0, area_sqft: 387.5, polygon: [{ x: 5.5, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 8 }, { x: 5.5, z: 8 }], floor_material: 'parquet_herringbone', wall_color: '#F8FAFC' },
      ],
      furniture: [
        { id: 'f1_desk', floor_id: 'floor_1', name: 'Study Desk', category: 'office', preset: 'office_desk', position: { x: 2.2, z: 2.0 }, rotation_y: 0, width: 1.5, depth: 0.75, height: 0.76, color: '#64748B' },
        { id: 'f1_bed', floor_id: 'floor_1', name: 'King Bed', category: 'bedroom', preset: 'queen_bed', position: { x: 8.0, z: 4.0 }, rotation_y: Math.PI / 2, width: 1.8, depth: 2.1, height: 0.95, color: '#E2E8F0' },
      ],
      stairs: [],
      columns: [],
    });
  }

  return baseVilla;
}
