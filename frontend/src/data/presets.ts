import { ArchitecturalModel, HousePresetId, HousePresetSpec, Floor } from '../types/architectural';

export const HOUSE_PRESETS: HousePresetSpec[] = [
  {
    id: '3bhk',
    design_id: 'preset_3bhk',
    title: '3BHK Modern Home',
    subtitle: '3 Bedrooms · 2 Baths · Living & Kitchen',
    style: 'Contemporary Minimal',
    estimate: '$340k Est. Build',
    featured: false,
    highlights: ['Open Living-Kitchen', 'Walkable Doors', 'Flat Roof Deck'],
    bedrooms: 3,
    bathrooms: 2,
    floors: 1,
    area_sqft: 1480,
    roof_type: 'flat',
  },
  {
    id: '4bhk',
    design_id: 'preset_4bhk',
    title: '4BHK Family Residence',
    subtitle: '4 Bedrooms · 3 Baths · Dining & Study',
    style: 'Modern Craftsman',
    estimate: '$485k Est. Build',
    featured: true,
    highlights: ['Split Bedroom Wing', 'Natural Daylighting', 'En-Suite Bath'],
    bedrooms: 4,
    bathrooms: 3,
    floors: 1,
    area_sqft: 2050,
    roof_type: 'flat',
  },
  {
    id: '5bhk',
    design_id: 'preset_5bhk',
    title: '5BHK Grand 2-Story',
    subtitle: '5 Bedrooms · 4 Baths · Upper Lounge',
    style: 'Architectural Duplex',
    estimate: '$690k Est. Build',
    featured: true,
    highlights: ['2-Story Atrium Stair', 'Upper Family Lounge', '5 Full Suites'],
    bedrooms: 5,
    bathrooms: 4,
    floors: 2,
    area_sqft: 2950,
    roof_type: 'flat',
  },
  {
    id: 'villa_courtyard',
    design_id: 'preset_villa_courtyard',
    title: 'Courtyard Luxury Villa',
    subtitle: '3 Suites · Great Room · Kitchen Island',
    style: 'Resort Courtyard Villa',
    estimate: '$740k Est. Build',
    featured: true,
    highlights: ['Columnated Veranda', 'Herringbone Floors', 'Island Kitchen'],
    bedrooms: 3,
    bathrooms: 3,
    floors: 1,
    area_sqft: 2250,
    roof_type: 'flat',
  },
  {
    id: 'villa_estate',
    design_id: 'preset_villa_estate',
    title: '2-Story Estate Villa',
    subtitle: '4 Suites · Double Lounge · Terrace',
    style: 'Signature Estate',
    estimate: '$960k Est. Build',
    featured: true,
    highlights: ['Penthouse Primary Suite', 'Veranda Columns', 'Sky Terrace Ready'],
    bedrooms: 4,
    bathrooms: 4,
    floors: 2,
    area_sqft: 3400,
    roof_type: 'flat',
  },
];

export function createSampleHouse(kind: HousePresetId = '3bhk'): ArchitecturalModel {
  const isTwoStory = kind === '5bhk' || kind === 'villa_estate';
  const isFourBhkSingle = kind === '4bhk';
  const isVilla = kind.startsWith('villa');

  const w = kind === '3bhk' ? 12.2 : isFourBhkSingle ? 14.0 : isVilla ? 14.4 : 13.4;
  const d = kind === '3bhk' ? 10.4 : isFourBhkSingle ? 11.6 : isVilla ? 11.4 : 10.8;
  const splitX = Number((w * 0.5).toFixed(2));
  const bathX = Number((splitX * 0.55).toFixed(2));
  const bathZ = Number((d * 0.65).toFixed(2));
  const z1 = Number((d * 0.34).toFixed(2));
  const z2 = Number((d * 0.67).toFixed(2));
  const b4z = Number((bathZ * 0.45).toFixed(2));

  const extMat = isVilla ? 'stucco_white' : 'stucco_white';
  const mainFloorMat = isVilla ? 'parquet_herringbone' : 'hardwood_oak';

  const walls: Floor['walls'] = [
    { id: 'w_n', floor_id: 'floor_0', start: { x: 0, z: 0 }, end: { x: w, z: 0 }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: extMat },
    { id: 'w_e', floor_id: 'floor_0', start: { x: w, z: 0 }, end: { x: w, z: d }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: extMat },
    { id: 'w_s', floor_id: 'floor_0', start: { x: w, z: d }, end: { x: 0, z: d }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: extMat },
    { id: 'w_w', floor_id: 'floor_0', start: { x: 0, z: d }, end: { x: 0, z: 0 }, thickness: 0.24, height: 2.8, wall_type: 'exterior', material_ext: extMat },
    { id: 'w_spine', floor_id: 'floor_0', start: { x: splitX, z: 0 }, end: { x: splitX, z: d }, thickness: 0.15, height: 2.8, wall_type: 'interior' },
    { id: 'w_bath_h', floor_id: 'floor_0', start: { x: 0, z: bathZ }, end: { x: bathX, z: bathZ }, thickness: 0.14, height: 2.8, wall_type: 'interior' },
    { id: 'w_bath_v', floor_id: 'floor_0', start: { x: bathX, z: bathZ }, end: { x: bathX, z: d }, thickness: 0.14, height: 2.8, wall_type: 'interior' },
    { id: 'w_bdiv1', floor_id: 'floor_0', start: { x: splitX, z: z1 }, end: { x: w, z: z1 }, thickness: 0.14, height: 2.8, wall_type: 'interior' },
    { id: 'w_bdiv2', floor_id: 'floor_0', start: { x: splitX, z: z2 }, end: { x: w, z: z2 }, thickness: 0.14, height: 2.8, wall_type: 'interior' },
  ];

  const doors: Floor['doors'] = [
    { id: 'd_entry', floor_id: 'floor_0', wall_id: 'w_s', position: { x: Number(((bathX + splitX) / 2).toFixed(2)), z: d }, width: 1.05, height: 2.1, swing_direction: 'left', door_type: 'single' },
    { id: 'd_bath1', floor_id: 'floor_0', wall_id: 'w_bath_h', position: { x: Number((bathX * 0.5).toFixed(2)), z: bathZ }, width: 0.82, height: 2.1, swing_direction: 'left', door_type: 'single' },
    { id: 'd_bed1', floor_id: 'floor_0', wall_id: 'w_spine', position: { x: splitX, z: Number((z1 * 0.5).toFixed(2)) }, width: 0.9, height: 2.1, swing_direction: 'left', door_type: 'single' },
    { id: 'd_bed2', floor_id: 'floor_0', wall_id: 'w_spine', position: { x: splitX, z: Number(((z1 + z2) / 2).toFixed(2)) }, width: 0.9, height: 2.1, swing_direction: 'right', door_type: 'single' },
    { id: 'd_bed3', floor_id: 'floor_0', wall_id: 'w_spine', position: { x: splitX, z: Number(((z2 + d) / 2).toFixed(2)) }, width: 0.9, height: 2.1, swing_direction: 'left', door_type: 'single' },
  ];

  const windows: Floor['windows'] = [
    { id: 'win_liv_w', floor_id: 'floor_0', wall_id: 'w_w', position: { x: 0, z: Number((bathZ * 0.5).toFixed(2)) }, width: 1.9, height: 1.4, sill_height: 0.8, window_type: 'casement' },
    { id: 'win_liv_n', floor_id: 'floor_0', wall_id: 'w_n', position: { x: Number((splitX * 0.55).toFixed(2)), z: 0 }, width: 1.8, height: 1.35, sill_height: 0.85, window_type: 'picture' },
    { id: 'win_b1', floor_id: 'floor_0', wall_id: 'w_e', position: { x: w, z: Number((z1 * 0.5).toFixed(2)) }, width: 1.5, height: 1.4, sill_height: 0.85, window_type: 'casement' },
    { id: 'win_b2', floor_id: 'floor_0', wall_id: 'w_e', position: { x: w, z: Number(((z1 + z2) / 2).toFixed(2)) }, width: 1.5, height: 1.4, sill_height: 0.85, window_type: 'casement' },
    { id: 'win_b3', floor_id: 'floor_0', wall_id: 'w_e', position: { x: w, z: Number(((z2 + d) / 2).toFixed(2)) }, width: 1.5, height: 1.4, sill_height: 0.85, window_type: 'casement' },
  ];

  const calcSqm = (poly: { x: number; z: number }[]) => {
    let s = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      s += a.x * b.z - b.x * a.z;
    }
    return Number((Math.abs(s) / 2).toFixed(1));
  };

  const livingPoly = isFourBhkSingle
    ? [
        { x: bathX, z: 0 }, { x: splitX, z: 0 }, { x: splitX, z: d }, { x: bathX, z: d },
        { x: bathX, z: bathZ }, { x: 0, z: bathZ }, { x: 0, z: b4z }, { x: bathX, z: b4z },
      ]
    : [
        { x: 0, z: 0 }, { x: splitX, z: 0 }, { x: splitX, z: d }, { x: bathX, z: d },
        { x: bathX, z: bathZ }, { x: 0, z: bathZ },
      ];
  const bathPoly = [{ x: 0, z: bathZ }, { x: bathX, z: bathZ }, { x: bathX, z: d }, { x: 0, z: d }];
  const b1Poly = [{ x: splitX, z: 0 }, { x: w, z: 0 }, { x: w, z: z1 }, { x: splitX, z: z1 }];
  const b2Poly = [{ x: splitX, z: z1 }, { x: w, z: z1 }, { x: w, z: z2 }, { x: splitX, z: z2 }];
  const b3Poly = [{ x: splitX, z: z2 }, { x: w, z: z2 }, { x: w, z: d }, { x: splitX, z: d }];

  const rooms: Floor['rooms'] = [
    { id: 'rm_living', floor_id: 'floor_0', name: isVilla ? 'Great Room & Kitchen' : 'Living & Kitchen', room_type: 'living', area_sqm: calcSqm(livingPoly), area_sqft: Number((calcSqm(livingPoly) * 10.7639).toFixed(0)), polygon: livingPoly, floor_material: mainFloorMat, wall_color: '#F8FAFC', light_on: true },
    { id: 'rm_bath', floor_id: 'floor_0', name: 'Common Bath', room_type: 'bathroom', area_sqm: calcSqm(bathPoly), area_sqft: Number((calcSqm(bathPoly) * 10.7639).toFixed(0)), polygon: bathPoly, floor_material: 'tile_marble', wall_color: '#F8FAFC', light_on: true },
    { id: 'rm_bed1', floor_id: 'floor_0', name: 'Master Suite', room_type: 'bedroom', area_sqm: calcSqm(b1Poly), area_sqft: Number((calcSqm(b1Poly) * 10.7639).toFixed(0)), polygon: b1Poly, floor_material: 'parquet_herringbone', wall_color: '#F8FAFC', light_on: true },
    { id: 'rm_bed2', floor_id: 'floor_0', name: 'Bedroom 2', room_type: 'bedroom', area_sqm: calcSqm(b2Poly), area_sqft: Number((calcSqm(b2Poly) * 10.7639).toFixed(0)), polygon: b2Poly, floor_material: 'hardwood_oak', wall_color: '#F8FAFC', light_on: true },
    { id: 'rm_bed3', floor_id: 'floor_0', name: 'Bedroom 3', room_type: 'bedroom', area_sqm: calcSqm(b3Poly), area_sqft: Number((calcSqm(b3Poly) * 10.7639).toFixed(0)), polygon: b3Poly, floor_material: 'carpet_plush', wall_color: '#F8FAFC', light_on: true },
  ];

  const furniture: Floor['furniture'] = [
    { id: 'f_sofa', floor_id: 'floor_0', name: 'Sectional Sofa', category: 'living', preset: 'sofa_3seat', position: { x: Number((splitX * 0.68).toFixed(2)), z: Number((bathZ * 0.45).toFixed(2)) }, rotation_y: Math.PI / 2, width: 2.1, depth: 0.9, height: 0.82, color: '#D6CFC2' },
    { id: 'f_coffee', floor_id: 'floor_0', name: 'Coffee Table', category: 'living', preset: 'coffee_table', position: { x: Number((splitX * 0.38).toFixed(2)), z: Number((bathZ * 0.45).toFixed(2)) }, rotation_y: 0, width: 1.15, depth: 0.65, height: 0.42, color: '#8B5E3C' },
    { id: 'f_dining', floor_id: 'floor_0', name: 'Dining Table', category: 'dining', preset: 'dining_table', position: { x: Number(((bathX + splitX) * 0.52).toFixed(2)), z: Number(((bathZ + d) * 0.46).toFixed(2)) }, rotation_y: 0, width: 1.5, depth: 0.88, height: 0.76, color: '#785134' },
    { id: 'f_plant', floor_id: 'floor_0', name: 'Indoor Plant', category: 'decor', preset: 'plant_pot', position: { x: 0.75, z: Number((bathZ - 0.7).toFixed(2)) }, rotation_y: 0, width: 0.52, depth: 0.52, height: 1.15, color: '#15803D' },
    { id: 'f_vanity', floor_id: 'floor_0', name: 'Bath Vanity', category: 'bathroom', preset: 'toilet_vanity', position: { x: Number((bathX * 0.48).toFixed(2)), z: Number((d - 0.55).toFixed(2)) }, rotation_y: 0, width: 1.0, depth: 0.52, height: 0.85, color: '#F1F5F9' },
    { id: 'f_bed1', floor_id: 'floor_0', name: 'Master Bed', category: 'bedroom', preset: 'queen_bed', position: { x: Number(((splitX + w) * 0.54).toFixed(2)), z: Number((z1 * 0.5).toFixed(2)) }, rotation_y: Math.PI / 2, width: 1.65, depth: 1.95, height: 0.92, color: '#E2D5C3' },
    { id: 'f_ward1', floor_id: 'floor_0', name: 'Master Wardrobe', category: 'bedroom', preset: 'wardrobe', position: { x: Number((w - 1.05).toFixed(2)), z: Number((z1 - 0.52).toFixed(2)) }, rotation_y: 0, width: 1.25, depth: 0.52, height: 2.0, color: '#785134' },
    { id: 'f_bed2', floor_id: 'floor_0', name: 'Queen Bed 2', category: 'bedroom', preset: 'queen_bed', position: { x: Number(((splitX + w) * 0.54).toFixed(2)), z: Number(((z1 + z2) / 2).toFixed(2)) }, rotation_y: Math.PI / 2, width: 1.5, depth: 1.9, height: 0.9, color: '#CBD5E1' },
    { id: 'f_bed3', floor_id: 'floor_0', name: 'Queen Bed 3', category: 'bedroom', preset: 'queen_bed', position: { x: Number(((splitX + w) * 0.54).toFixed(2)), z: Number(((z2 + d) / 2).toFixed(2)) }, rotation_y: Math.PI / 2, width: 1.5, depth: 1.9, height: 0.9, color: '#E2D5C3' },
  ];

  if (isFourBhkSingle) {
    walls.push(
      { id: 'w_b4_h', floor_id: 'floor_0', start: { x: 0, z: b4z }, end: { x: bathX, z: b4z }, thickness: 0.14, height: 2.8, wall_type: 'interior' },
      { id: 'w_b4_v', floor_id: 'floor_0', start: { x: bathX, z: 0 }, end: { x: bathX, z: b4z }, thickness: 0.14, height: 2.8, wall_type: 'interior' }
    );
    doors.push({ id: 'd_bed4', floor_id: 'floor_0', wall_id: 'w_b4_v', position: { x: bathX, z: Number((b4z * 0.5).toFixed(2)) }, width: 0.85, height: 2.1, swing_direction: 'left', door_type: 'single' });
    const b4Poly = [{ x: 0, z: 0 }, { x: bathX, z: 0 }, { x: bathX, z: b4z }, { x: 0, z: b4z }];
    rooms.push({ id: 'rm_bed4', floor_id: 'floor_0', name: 'Bedroom 4', room_type: 'bedroom', area_sqm: calcSqm(b4Poly), area_sqft: Number((calcSqm(b4Poly) * 10.7639).toFixed(0)), polygon: b4Poly, floor_material: 'hardwood_oak', wall_color: '#F8FAFC', light_on: true });
    furniture.push({ id: 'f_bed4', floor_id: 'floor_0', name: 'Queen Bed 4', category: 'bedroom', preset: 'queen_bed', position: { x: Number((bathX * 0.5).toFixed(2)), z: Number((b4z * 0.5).toFixed(2)) }, rotation_y: 0, width: 1.45, depth: 1.85, height: 0.9, color: '#94A3B8' });
  } else {
    furniture.push({ id: 'f_kitchen', floor_id: 'floor_0', name: 'Kitchen Counter', category: 'kitchen', preset: 'kitchen_counter', position: { x: Number((bathX * 0.55).toFixed(2)), z: 0.65 }, rotation_y: 0, width: 2.2, depth: 0.65, height: 0.9, color: '#E2E8F0' });
  }

  const floors: Floor[] = [
    {
      id: 'floor_0',
      name: 'Ground Floor',
      level: 0,
      elevation: 0,
      height: 2.8,
      walls,
      doors,
      windows,
      rooms,
      furniture,
      stairs: isTwoStory
        ? [{ id: 'st_main', floor_id: 'floor_0', start: { x: splitX - 1.3, z: d - 2.6 }, end: { x: splitX - 0.3, z: d - 0.4 }, width: 1.0, height: 2.8, risers_count: 14, stair_type: 'straight' }]
        : [],
      columns: isVilla
        ? [
            { id: 'col_1', floor_id: 'floor_0', position: { x: 0.6, z: d + 0.8 }, radius_or_size: 0.24, height: 2.8, shape: 'square' },
            { id: 'col_2', floor_id: 'floor_0', position: { x: splitX, z: d + 0.8 }, radius_or_size: 0.24, height: 2.8, shape: 'square' },
          ]
        : [],
    },
  ];

  if (isTwoStory) {
    const midZ = Number((d * 0.5).toFixed(2));
    const upLoungePoly = [{ x: 0, z: 0 }, { x: splitX, z: 0 }, { x: splitX, z: d }, { x: 0, z: d }];
    const upB4Poly = [{ x: splitX, z: 0 }, { x: w, z: 0 }, { x: w, z: midZ }, { x: splitX, z: midZ }];
    const upB5Poly = [{ x: splitX, z: midZ }, { x: w, z: midZ }, { x: w, z: d }, { x: splitX, z: d }];

    floors.push({
      id: 'floor_1',
      name: 'First Floor',
      level: 1,
      elevation: 2.8,
      height: 2.7,
      walls: [
        { id: 'f1_n', floor_id: 'floor_1', start: { x: 0, z: 0 }, end: { x: w, z: 0 }, thickness: 0.22, height: 2.7, wall_type: 'exterior', material_ext: extMat },
        { id: 'f1_e', floor_id: 'floor_1', start: { x: w, z: 0 }, end: { x: w, z: d }, thickness: 0.22, height: 2.7, wall_type: 'exterior', material_ext: extMat },
        { id: 'f1_s', floor_id: 'floor_1', start: { x: w, z: d }, end: { x: 0, z: d }, thickness: 0.22, height: 2.7, wall_type: 'exterior', material_ext: extMat },
        { id: 'f1_w', floor_id: 'floor_1', start: { x: 0, z: d }, end: { x: 0, z: 0 }, thickness: 0.22, height: 2.7, wall_type: 'exterior', material_ext: extMat },
        { id: 'f1_spine', floor_id: 'floor_1', start: { x: splitX, z: 0 }, end: { x: splitX, z: d }, thickness: 0.14, height: 2.7, wall_type: 'interior' },
        { id: 'f1_div', floor_id: 'floor_1', start: { x: splitX, z: midZ }, end: { x: w, z: midZ }, thickness: 0.14, height: 2.7, wall_type: 'interior' },
      ],
      doors: [
        { id: 'f1_d1', floor_id: 'floor_1', wall_id: 'f1_spine', position: { x: splitX, z: Number((midZ * 0.5).toFixed(2)) }, width: 0.9, height: 2.1, swing_direction: 'left', door_type: 'single' },
        { id: 'f1_d2', floor_id: 'floor_1', wall_id: 'f1_spine', position: { x: splitX, z: Number(((midZ + d) / 2).toFixed(2)) }, width: 0.9, height: 2.1, swing_direction: 'right', door_type: 'single' },
      ],
      windows: [
        { id: 'f1_win_w', floor_id: 'floor_1', wall_id: 'f1_w', position: { x: 0, z: Number((d * 0.5).toFixed(2)) }, width: 1.8, height: 1.4, sill_height: 0.85, window_type: 'casement' },
        { id: 'f1_win_e1', floor_id: 'floor_1', wall_id: 'f1_e', position: { x: w, z: Number((midZ * 0.5).toFixed(2)) }, width: 1.5, height: 1.4, sill_height: 0.85, window_type: 'casement' },
        { id: 'f1_win_e2', floor_id: 'floor_1', wall_id: 'f1_e', position: { x: w, z: Number(((midZ + d) / 2).toFixed(2)) }, width: 1.5, height: 1.4, sill_height: 0.85, window_type: 'casement' },
      ],
      rooms: [
        { id: 'f1_lounge', floor_id: 'floor_1', name: 'Upper Family Lounge', room_type: 'living', area_sqm: calcSqm(upLoungePoly), area_sqft: Number((calcSqm(upLoungePoly) * 10.7639).toFixed(0)), polygon: upLoungePoly, floor_material: 'hardwood_oak', wall_color: '#F8FAFC', light_on: true },
        { id: 'f1_bed4', floor_id: 'floor_1', name: 'Bedroom 4', room_type: 'bedroom', area_sqm: calcSqm(upB4Poly), area_sqft: Number((calcSqm(upB4Poly) * 10.7639).toFixed(0)), polygon: upB4Poly, floor_material: 'parquet_herringbone', wall_color: '#F8FAFC', light_on: true },
        { id: 'f1_bed5', floor_id: 'floor_1', name: kind === '5bhk' ? 'Bedroom 5' : 'Villa Penthouse Suite', room_type: 'bedroom', area_sqm: calcSqm(upB5Poly), area_sqft: Number((calcSqm(upB5Poly) * 10.7639).toFixed(0)), polygon: upB5Poly, floor_material: 'carpet_plush', wall_color: '#F8FAFC', light_on: true },
      ],
      furniture: [
        { id: 'f1_sofa', floor_id: 'floor_1', name: 'Upper Sofa', category: 'living', preset: 'sofa_3seat', position: { x: Number((splitX * 0.45).toFixed(2)), z: Number((d * 0.45).toFixed(2)) }, rotation_y: 0, width: 2.0, depth: 0.9, height: 0.82, color: '#3B82F6' },
        { id: 'f1_b4', floor_id: 'floor_1', name: 'Upper Bed 4', category: 'bedroom', preset: 'queen_bed', position: { x: Number(((splitX + w) * 0.52).toFixed(2)), z: Number((midZ * 0.5).toFixed(2)) }, rotation_y: Math.PI / 2, width: 1.6, depth: 2.0, height: 0.92, color: '#CBD5E1' },
        { id: 'f1_b5', floor_id: 'floor_1', name: 'Upper Bed 5', category: 'bedroom', preset: 'queen_bed', position: { x: Number(((splitX + w) * 0.52).toFixed(2)), z: Number(((midZ + d) / 2).toFixed(2)) }, rotation_y: Math.PI / 2, width: 1.6, depth: 2.0, height: 0.92, color: '#94A3B8' },
      ],
      stairs: [],
      columns: [],
    });
  }

  const presetMeta = HOUSE_PRESETS.find((p) => p.id === kind) || HOUSE_PRESETS[0];

  return {
    schema_version: '2.0',
    project_id: `preset_${kind}`,
    name: presetMeta.title,
    units: 'feet',
    unit_system: 'imperial',
    building: {
      total_floors: floors.length,
      default_height: 2.8,
      units: 'feet',
      roof: { roof_type: 'flat', pitch: 18, overhang: 0.45, thickness: 0.18, material: 'slate_shingle', visible: false },
      site: { plot_width: Math.round(w + 8), plot_depth: Math.round(d + 10), has_driveway: true, has_garden: true, has_boundary_wall: true },
    },
    calibration: { pixel_distance: 100, real_meters: 2, meters_per_pixel: 0.02, is_calibrated: true },
    checkpoints: [],
    floors,
  };
}
