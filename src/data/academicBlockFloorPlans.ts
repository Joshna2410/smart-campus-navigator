export type FloorNumber = 1 | 2 | 3 | 4;

export type IndoorHotspotType =
  | 'classroom'
  | 'lab'
  | 'office'
  | 'library'
  | 'washroom'
  | 'stairs'
  | 'lift'
  | 'facility';

export interface IndoorHotspot {
  id: string;
  floor: FloorNumber;
  code: string;
  name: string;
  wing: string;
  type: IndoorHotspotType;
  /** Image-relative percentage coordinates (0..100) measured on the original 1280×960 photo */
  x: number;
  y: number;
  /** Connected corridor node on the same floor for indoor wayfinding */
  corridorNodeId: string;
  description?: string;
  /** Vertical connector group shared across floors (e.g. 'lift-teja', 'stairs-west') */
  connectorGroupId?: string;
}

export interface IndoorNode {
  id: string;
  floor: FloorNumber;
  label: string;
  x: number;
  y: number;
  isVertical?: boolean;
  connectorKind?: 'lift' | 'stairs';
  connectorGroupId?: string;
}

export interface IndoorEdge {
  from: string;
  to: string;
  kind: 'corridor' | 'lift' | 'stairs';
  label: string;
  /** Relative cost in arbitrary walking units (NOT fabricated real-world meters) */
  cost: number;
}

export interface FloorPlanMeta {
  floor: FloorNumber;
  label: string;
  shortLabel: string;
  imageUrl: string;
  originalFilename: string;
  width: number;
  height: number;
  notes: string;
}

export const ACADEMIC_BLOCK_BUILDING_ID = 'adm';

export const INDOOR_TYPE_META: Record<
  IndoorHotspotType,
  { label: string; color: string; bgSoft: string; text: string; border: string }
> = {
  classroom: { label: 'Lecture Hall', color: '#2563eb', bgSoft: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200' },
  lab: { label: 'Laboratory', color: '#0891b2', bgSoft: 'bg-cyan-50', text: 'text-cyan-800', border: 'border-cyan-200' },
  office: { label: 'Office / Staff', color: '#0f2140', bgSoft: 'bg-slate-100', text: 'text-slate-800', border: 'border-slate-300' },
  library: { label: 'Library', color: '#4f46e5', bgSoft: 'bg-indigo-50', text: 'text-indigo-800', border: 'border-indigo-200' },
  washroom: { label: 'Washroom', color: '#0d9488', bgSoft: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200' },
  stairs: { label: 'Staircase', color: '#ea580c', bgSoft: 'bg-orange-50', text: 'text-orange-800', border: 'border-orange-200' },
  lift: { label: 'Lift (All 4 Floors)', color: '#ca8a04', bgSoft: 'bg-amber-50', text: 'text-amber-900', border: 'border-amber-300' },
  facility: { label: 'Center / Hall', color: '#7c3aed', bgSoft: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-200' },
};

/**
 * Actual uploaded floor-plan images for VIIT Main Block (Academic Block).
 * NOTE: There is NO ground floor image in `public/floor-plans/academic-block/`.
 * Exact original filename `first-floor .jpeg` (with trailing space) is preserved via `%20`.
 */
export const ACADEMIC_BLOCK_FLOORS: FloorPlanMeta[] = [
  {
    floor: 1,
    label: 'First Floor',
    shortLabel: '1st Floor',
    imageUrl: '/floor-plans/academic-block/first-floor%20.jpeg',
    originalFilename: 'first-floor .jpeg',
    width: 1280,
    height: 960,
    notes: 'Actual wall-mounted board photo. Shows West & East staircases, Teja Block lift, Principal Chamber, Administrative Office, IDEA Lab, and Agni Block labs.',
  },
  {
    floor: 2,
    label: 'Second Floor',
    shortLabel: '2nd Floor',
    imageUrl: '/floor-plans/academic-block/second-floor.jpeg',
    originalFilename: 'second-floor.jpeg',
    width: 1280,
    height: 960,
    notes: 'Actual wall-mounted board photo. Houses G-02 Library (incl. Digital Library & Staff Area), West & East stair landings, Teja Block lift, VLSI & DSP Labs.',
  },
  {
    floor: 3,
    label: 'Third Floor',
    shortLabel: '3rd Floor',
    imageUrl: '/floor-plans/academic-block/third-floor.jpeg',
    originalFilename: 'third-floor.jpeg',
    width: 1280,
    height: 960,
    notes: 'Actual wall-mounted board photo. Houses G-03 Aryabatta Center for Computing, AB-03 & EF-03 Lecture Halls, IQAC Office, and Teja Block lift. (Stair hatching is not printed on the 3rd-floor board.)',
  },
  {
    floor: 4,
    label: 'Fourth Floor',
    shortLabel: '4th Floor',
    imageUrl: '/floor-plans/academic-block/fourth-floor.jpeg',
    originalFilename: 'fourth-floor.jpeg',
    width: 1280,
    height: 960,
    notes: 'Actual wall-mounted board photo. Houses G-04 Abdul Kalam Center for National Building, AB-04 Computer Programming Hall, EF-04 Drawing Hall, and Teja Block lift. (Aakash wing rooms are printed as E-43 & E-44 on the physical board.)',
  },
];

export const INDOOR_NODES: IndoorNode[] = [
  // ---- FLOOR 1 ----
  { id: 'f1_hub_w', floor: 1, label: 'West Corridor Hub (Aakash / Vayu / Prudhvi)', x: 28, y: 49 },
  { id: 'f1_hub_e', floor: 1, label: 'East Corridor Hub (Teja / Varun / Agni)', x: 69, y: 49 },
  { id: 'f1_stairs_w', floor: 1, label: 'West Staircase (Vayu–Prudhvi)', x: 30.5, y: 41.5, isVertical: true, connectorKind: 'stairs', connectorGroupId: 'stairs-west' },
  { id: 'f1_stairs_e', floor: 1, label: 'East Staircase (Teja–Varun)', x: 70.5, y: 42.5, isVertical: true, connectorKind: 'stairs', connectorGroupId: 'stairs-east' },
  { id: 'f1_lift', floor: 1, label: 'Teja Block Lift (Floor 1)', x: 64.1, y: 42.6, isVertical: true, connectorKind: 'lift', connectorGroupId: 'lift-teja' },
  { id: 'f1_vayu', floor: 1, label: 'Vayu Block Corridor', x: 18, y: 31 },
  { id: 'f1_prudhvi', floor: 1, label: 'Prudhvi Block Corridor', x: 40, y: 38 },
  { id: 'f1_teja', floor: 1, label: 'Teja Block Corridor', x: 56, y: 33 },
  { id: 'f1_varun', floor: 1, label: 'Varun Block 3.66m Corridor', x: 80, y: 33 },
  { id: 'f1_aakash', floor: 1, label: 'Aakash Block 3.66m Corridor', x: 17, y: 69 },
  { id: 'f1_agni', floor: 1, label: 'Agni Block 3.66m Corridor', x: 81, y: 71 },

  // ---- FLOOR 2 ----
  { id: 'f2_hub_w', floor: 2, label: 'West Corridor Hub (Aakash / Vayu / Prudhvi)', x: 35, y: 53 },
  { id: 'f2_hub_e', floor: 2, label: 'East Corridor Hub (Teja / Varun / Agni)', x: 65, y: 53 },
  { id: 'f2_stairs_w', floor: 2, label: 'West Staircase Landing', x: 34.2, y: 46.8, isVertical: true, connectorKind: 'stairs', connectorGroupId: 'stairs-west' },
  { id: 'f2_stairs_e', floor: 2, label: 'East Staircase Landing', x: 65.5, y: 47.0, isVertical: true, connectorKind: 'stairs', connectorGroupId: 'stairs-east' },
  { id: 'f2_lift', floor: 2, label: 'Teja Block Lift (Floor 2)', x: 60.8, y: 47.6, isVertical: true, connectorKind: 'lift', connectorGroupId: 'lift-teja' },
  { id: 'f2_vayu', floor: 2, label: 'Vayu Block Corridor', x: 25, y: 37 },
  { id: 'f2_prudhvi', floor: 2, label: 'Prudhvi Block 3.66m Corridor', x: 42, y: 43 },
  { id: 'f2_teja', floor: 2, label: 'Teja Block Corridor', x: 55, y: 39 },
  { id: 'f2_varun', floor: 2, label: 'Varun Block 3.66m Corridor', x: 75, y: 39 },
  { id: 'f2_aakash', floor: 2, label: 'Aakash Block 3.66m Corridor', x: 24, y: 70 },
  { id: 'f2_agni', floor: 2, label: 'Agni Block 3.66m Corridor', x: 75, y: 71 },
  { id: 'f2_g', floor: 2, label: 'G-02 Library Entrance Corridor', x: 50, y: 65 },

  // ---- FLOOR 3 ----
  { id: 'f3_hub_w', floor: 3, label: 'West Corridor Hub (AB-03)', x: 35, y: 49 },
  { id: 'f3_hub_e', floor: 3, label: 'East Corridor Hub (EF-03)', x: 65, y: 49 },
  { id: 'f3_lift', floor: 3, label: 'Teja Block Lift (Floor 3)', x: 61.2, y: 43.2, isVertical: true, connectorKind: 'lift', connectorGroupId: 'lift-teja' },
  { id: 'f3_vayu', floor: 3, label: 'Vayu Block 3.66m Corridor', x: 26, y: 34 },
  { id: 'f3_prudhvi', floor: 3, label: 'Prudhvi Block 3.66m Corridor', x: 42, y: 38 },
  { id: 'f3_teja', floor: 3, label: 'Teja Block Corridor', x: 56, y: 35 },
  { id: 'f3_varun', floor: 3, label: 'Varun Block 3.66m Corridor', x: 75, y: 35 },
  { id: 'f3_aakash', floor: 3, label: 'Aakash Block 3.66m Corridor', x: 24, y: 66 },
  { id: 'f3_agni', floor: 3, label: 'Agni Block 3.66m Corridor', x: 75, y: 67 },
  { id: 'f3_g', floor: 3, label: 'G-03 Computing Center Entrance', x: 50, y: 62 },

  // ---- FLOOR 4 ----
  { id: 'f4_hub_w', floor: 4, label: 'West Corridor Hub (AB-04)', x: 31, y: 51 },
  { id: 'f4_hub_e', floor: 4, label: 'East Corridor Hub (EF-04)', x: 68, y: 51 },
  { id: 'f4_lift', floor: 4, label: 'Teja Block Lift (Floor 4)', x: 62.5, y: 45.6, isVertical: true, connectorKind: 'lift', connectorGroupId: 'lift-teja' },
  { id: 'f4_vayu', floor: 4, label: 'Vayu Block 3.66m Corridor', x: 21, y: 36 },
  { id: 'f4_prudhvi', floor: 4, label: 'Prudhvi Block Corridor', x: 41, y: 42 },
  { id: 'f4_teja', floor: 4, label: 'Teja Block Corridor', x: 56, y: 36 },
  { id: 'f4_varun', floor: 4, label: 'Varun Block 3.66m Corridor', x: 79, y: 36 },
  { id: 'f4_aakash', floor: 4, label: 'Aakash Block 3.66m Corridor', x: 18, y: 71 },
  { id: 'f4_agni', floor: 4, label: 'Agni Block 3.66m Corridor', x: 80, y: 73 },
  { id: 'f4_g', floor: 4, label: 'G-04 Abdul Kalam Center Entrance', x: 49, y: 66 },
];

export const INDOOR_EDGES: IndoorEdge[] = [
  // Floor 1 corridors
  { from: 'f1_hub_w', to: 'f1_hub_e', kind: 'corridor', label: 'South Courtyard Corridor', cost: 40 },
  { from: 'f1_hub_w', to: 'f1_stairs_w', kind: 'corridor', label: 'West Stair Access', cost: 8 },
  { from: 'f1_hub_w', to: 'f1_vayu', kind: 'corridor', label: 'Vayu Block Corridor', cost: 20 },
  { from: 'f1_hub_w', to: 'f1_prudhvi', kind: 'corridor', label: 'Prudhvi Block Corridor', cost: 16 },
  { from: 'f1_hub_w', to: 'f1_aakash', kind: 'corridor', label: 'Aakash Block 3.66m Corridor', cost: 24 },
  { from: 'f1_prudhvi', to: 'f1_teja', kind: 'corridor', label: 'North Courtyard Walk', cost: 18 },
  { from: 'f1_teja', to: 'f1_lift', kind: 'corridor', label: 'Teja Block Lift Lobby', cost: 12 },
  { from: 'f1_lift', to: 'f1_hub_e', kind: 'corridor', label: 'Teja–East Hub Link', cost: 8 },
  { from: 'f1_hub_e', to: 'f1_stairs_e', kind: 'corridor', label: 'East Stair Access', cost: 7 },
  { from: 'f1_hub_e', to: 'f1_varun', kind: 'corridor', label: 'Varun Block 3.66m Corridor', cost: 20 },
  { from: 'f1_hub_e', to: 'f1_agni', kind: 'corridor', label: 'Agni Block 3.66m Corridor', cost: 24 },

  // Floor 2 corridors
  { from: 'f2_hub_w', to: 'f2_g', kind: 'corridor', label: 'Library West Approach', cost: 20 },
  { from: 'f2_hub_e', to: 'f2_g', kind: 'corridor', label: 'Library East Approach', cost: 20 },
  { from: 'f2_hub_w', to: 'f2_stairs_w', kind: 'corridor', label: 'West Stair Landing', cost: 7 },
  { from: 'f2_hub_w', to: 'f2_vayu', kind: 'corridor', label: 'Vayu Block Corridor', cost: 19 },
  { from: 'f2_hub_w', to: 'f2_prudhvi', kind: 'corridor', label: 'Prudhvi Block 3.66m Corridor', cost: 13 },
  { from: 'f2_hub_w', to: 'f2_aakash', kind: 'corridor', label: 'Aakash Block 3.66m Corridor', cost: 20 },
  { from: 'f2_prudhvi', to: 'f2_teja', kind: 'corridor', label: 'North Courtyard Walk', cost: 15 },
  { from: 'f2_teja', to: 'f2_lift', kind: 'corridor', label: 'Teja Block Lift Lobby', cost: 11 },
  { from: 'f2_lift', to: 'f2_hub_e', kind: 'corridor', label: 'Teja–East Hub Link', cost: 7 },
  { from: 'f2_hub_e', to: 'f2_stairs_e', kind: 'corridor', label: 'East Stair Landing', cost: 6 },
  { from: 'f2_hub_e', to: 'f2_varun', kind: 'corridor', label: 'Varun Block 3.66m Corridor', cost: 18 },
  { from: 'f2_hub_e', to: 'f2_agni', kind: 'corridor', label: 'Agni Block 3.66m Corridor', cost: 20 },

  // Floor 3 corridors
  { from: 'f3_hub_w', to: 'f3_g', kind: 'corridor', label: 'G-03 West Approach', cost: 20 },
  { from: 'f3_hub_e', to: 'f3_g', kind: 'corridor', label: 'G-03 East Approach', cost: 20 },
  { from: 'f3_hub_w', to: 'f3_vayu', kind: 'corridor', label: 'Vayu Block 3.66m Corridor', cost: 18 },
  { from: 'f3_hub_w', to: 'f3_prudhvi', kind: 'corridor', label: 'Prudhvi Block 3.66m Corridor', cost: 13 },
  { from: 'f3_hub_w', to: 'f3_aakash', kind: 'corridor', label: 'Aakash Block 3.66m Corridor', cost: 20 },
  { from: 'f3_prudhvi', to: 'f3_teja', kind: 'corridor', label: 'North Courtyard Walk', cost: 15 },
  { from: 'f3_teja', to: 'f3_lift', kind: 'corridor', label: 'Teja Block Lift Lobby', cost: 10 },
  { from: 'f3_lift', to: 'f3_hub_e', kind: 'corridor', label: 'Teja–East Hub Link', cost: 7 },
  { from: 'f3_hub_e', to: 'f3_varun', kind: 'corridor', label: 'Varun Block 3.66m Corridor', cost: 18 },
  { from: 'f3_hub_e', to: 'f3_agni', kind: 'corridor', label: 'Agni Block 3.66m Corridor', cost: 20 },

  // Floor 4 corridors
  { from: 'f4_hub_w', to: 'f4_g', kind: 'corridor', label: 'G-04 West Approach', cost: 22 },
  { from: 'f4_hub_e', to: 'f4_g', kind: 'corridor', label: 'G-04 East Approach', cost: 22 },
  { from: 'f4_hub_w', to: 'f4_vayu', kind: 'corridor', label: 'Vayu Block 3.66m Corridor', cost: 18 },
  { from: 'f4_hub_w', to: 'f4_prudhvi', kind: 'corridor', label: 'Prudhvi Block Corridor', cost: 14 },
  { from: 'f4_hub_w', to: 'f4_aakash', kind: 'corridor', label: 'Aakash Block 3.66m Corridor', cost: 22 },
  { from: 'f4_prudhvi', to: 'f4_teja', kind: 'corridor', label: 'North Courtyard Walk', cost: 16 },
  { from: 'f4_teja', to: 'f4_lift', kind: 'corridor', label: 'Teja Block Lift Lobby', cost: 12 },
  { from: 'f4_lift', to: 'f4_hub_e', kind: 'corridor', label: 'Teja–East Hub Link', cost: 8 },
  { from: 'f4_hub_e', to: 'f4_varun', kind: 'corridor', label: 'Varun Block 3.66m Corridor', cost: 19 },
  { from: 'f4_hub_e', to: 'f4_agni', kind: 'corridor', label: 'Agni Block 3.66m Corridor', cost: 22 },

  // Verified Vertical Connectors
  // Lift is drawn on ALL 4 floor-plan boards (1 ↔ 2 ↔ 3 ↔ 4)
  { from: 'f1_lift', to: 'f2_lift', kind: 'lift', label: 'Teja Block Lift (1st ↔ 2nd Floor)', cost: 12 },
  { from: 'f2_lift', to: 'f3_lift', kind: 'lift', label: 'Teja Block Lift (2nd ↔ 3rd Floor)', cost: 12 },
  { from: 'f3_lift', to: 'f4_lift', kind: 'lift', label: 'Teja Block Lift (3rd ↔ 4th Floor)', cost: 12 },

  // Staircases are explicitly drawn on First & Second Floor boards ONLY (1 ↔ 2)
  { from: 'f1_stairs_w', to: 'f2_stairs_w', kind: 'stairs', label: 'West Staircase (1st ↔ 2nd Floor)', cost: 16 },
  { from: 'f1_stairs_e', to: 'f2_stairs_e', kind: 'stairs', label: 'East Staircase (1st ↔ 2nd Floor)', cost: 16 },
];

/**
 * Interactive hotspots transcribed strictly from the actual wall-mounted VIIT floor-plan boards.
 * Zero invented room numbers.
 */
export const INDOOR_HOTSPOTS: IndoorHotspot[] = [
  // ===================== FIRST FLOOR =====================
  { id: 'f1-b11', floor: 1, code: 'B-11', name: 'Chairman Room', wing: 'Vayu Block', type: 'office', x: 14.3, y: 20.6, corridorNodeId: 'f1_vayu' },
  { id: 'f1-b12', floor: 1, code: 'B-12', name: 'Admissions Office Room', wing: 'Vayu Block', type: 'office', x: 18.6, y: 25.4, corridorNodeId: 'f1_vayu' },
  { id: 'f1-b13', floor: 1, code: 'B-13', name: 'CEO Room', wing: 'Vayu Block', type: 'office', x: 22.8, y: 30.2, corridorNodeId: 'f1_vayu' },
  { id: 'f1-b14b', floor: 1, code: 'B-14(B)', name: 'Ladies Toilets', wing: 'Vayu Block', type: 'washroom', x: 26.2, y: 34.4, corridorNodeId: 'f1_vayu' },
  { id: 'f1-b14a', floor: 1, code: 'B-14(A)', name: 'Gents Toilets', wing: 'Vayu Block', type: 'washroom', x: 27.6, y: 36.4, corridorNodeId: 'f1_vayu' },
  { id: 'f1-stairs-w', floor: 1, code: 'ST-W', name: 'West Staircase', wing: 'Vayu–Prudhvi', type: 'stairs', x: 30.5, y: 41.5, corridorNodeId: 'f1_stairs_w', connectorGroupId: 'stairs-west', description: 'Connects First Floor and Second Floor (drawn on both boards).' },

  { id: 'f1-c11', floor: 1, code: 'C-11', name: 'Principal Chamber', wing: 'Prudhvi Block', type: 'office', x: 35.8, y: 37.2, corridorNodeId: 'f1_prudhvi' },
  { id: 'f1-c12', floor: 1, code: 'C-12', name: 'Administrative Office', wing: 'Prudhvi Block', type: 'office', x: 42.1, y: 31.8, corridorNodeId: 'f1_prudhvi', description: 'Main administrative office (includes adjacent Cabins 1–4 shown behind C-11/C-12).' },

  { id: 'f1-d11', floor: 1, code: 'D-11', name: 'Exam Cell Strong Room', wing: 'Teja Block', type: 'office', x: 50.0, y: 21.8, corridorNodeId: 'f1_teja' },
  { id: 'f1-d12', floor: 1, code: 'D-12', name: 'Exam Cell Strong Room', wing: 'Teja Block', type: 'office', x: 53.7, y: 26.2, corridorNodeId: 'f1_teja' },
  { id: 'f1-d13', floor: 1, code: 'D-13', name: 'ACs Cabins / Spot Room', wing: 'Teja Block', type: 'office', x: 58.2, y: 31.3, corridorNodeId: 'f1_teja' },
  { id: 'f1-d14', floor: 1, code: 'D-14', name: 'DE / CE Room', wing: 'Teja Block', type: 'office', x: 63.0, y: 36.8, corridorNodeId: 'f1_teja' },
  { id: 'f1-lift', floor: 1, code: 'LIFT', name: 'Teja Block Lift', wing: 'Teja Block', type: 'lift', x: 64.1, y: 42.6, corridorNodeId: 'f1_lift', connectorGroupId: 'lift-teja', description: 'Connects First, Second, Third, and Fourth floors.' },

  { id: 'f1-stairs-e', floor: 1, code: 'ST-E', name: 'East Staircase', wing: 'Teja–Varun', type: 'stairs', x: 70.5, y: 42.5, corridorNodeId: 'f1_stairs_e', connectorGroupId: 'stairs-east', description: 'Connects First Floor and Second Floor (drawn on both boards).' },
  { id: 'f1-e11a', floor: 1, code: 'E-11(A)', name: 'Gents Toilets', wing: 'Varun Block', type: 'washroom', x: 73.1, y: 36.0, corridorNodeId: 'f1_varun' },
  { id: 'f1-e11b', floor: 1, code: 'E-11(B)', name: 'Ladies Toilets', wing: 'Varun Block', type: 'washroom', x: 74.6, y: 34.0, corridorNodeId: 'f1_varun' },
  { id: 'f1-e12', floor: 1, code: 'E-12', name: 'IDEA Lab', wing: 'Varun Block', type: 'lab', x: 82.8, y: 27.6, corridorNodeId: 'f1_varun', description: 'IDEA Lab with adjacent Cabins 1–4 shown on the board.' },

  { id: 'f1-f11', floor: 1, code: 'F-11', name: 'FM & HM Lab', wing: 'Agni Block', type: 'lab', x: 74.2, y: 66.2, corridorNodeId: 'f1_agni' },
  { id: 'f1-f12', floor: 1, code: 'F-12', name: 'Instrumentation & Metrology Lab / EM Lab', wing: 'Agni Block', type: 'lab', x: 80.5, y: 73.2, corridorNodeId: 'f1_agni' },
  { id: 'f1-f13', floor: 1, code: 'F-13', name: 'Heat Transfer Lab', wing: 'Agni Block', type: 'lab', x: 87.2, y: 80.2, corridorNodeId: 'f1_agni' },

  { id: 'f1-a11', floor: 1, code: 'A-11', name: 'CSE Staff Room 1', wing: 'Aakash Block', type: 'office', x: 25.0, y: 65.5, corridorNodeId: 'f1_aakash' },
  { id: 'f1-a12', floor: 1, code: 'A-12', name: 'Lecture Hall', wing: 'Aakash Block', type: 'classroom', x: 18.7, y: 73.0, corridorNodeId: 'f1_aakash' },
  { id: 'f1-a13', floor: 1, code: 'A-13', name: 'Lecture Hall', wing: 'Aakash Block', type: 'classroom', x: 12.6, y: 80.4, corridorNodeId: 'f1_aakash' },

  // ===================== SECOND FLOOR =====================
  { id: 'f2-b24', floor: 2, code: 'B-24', name: 'Lecture Hall', wing: 'Vayu Block', type: 'classroom', x: 22.0, y: 30.8, corridorNodeId: 'f2_vayu' },
  { id: 'f2-b23', floor: 2, code: 'B-23', name: 'Lecture Hall', wing: 'Vayu Block', type: 'classroom', x: 25.3, y: 34.8, corridorNodeId: 'f2_vayu' },
  { id: 'f2-b22', floor: 2, code: 'B-22', name: 'Lecture Hall', wing: 'Vayu Block', type: 'classroom', x: 28.8, y: 38.6, corridorNodeId: 'f2_vayu' },
  { id: 'f2-b21b', floor: 2, code: 'B-21(B)', name: 'Ladies Toilet', wing: 'Vayu Block', type: 'washroom', x: 31.3, y: 41.8, corridorNodeId: 'f2_vayu' },
  { id: 'f2-b21a', floor: 2, code: 'B-21(A)', name: 'Gents Toilet', wing: 'Vayu Block', type: 'washroom', x: 32.5, y: 43.2, corridorNodeId: 'f2_vayu' },
  { id: 'f2-stairs-w', floor: 2, code: 'ST-W', name: 'West Staircase Landing', wing: 'Vayu–Prudhvi', type: 'stairs', x: 34.2, y: 46.8, corridorNodeId: 'f2_stairs_w', connectorGroupId: 'stairs-west', description: 'Connects First Floor and Second Floor.' },

  { id: 'f2-c21', floor: 2, code: 'C-21', name: 'EEE Staff Room', wing: 'Prudhvi Block', type: 'office', x: 38.8, y: 44.0, corridorNodeId: 'f2_prudhvi' },
  { id: 'f2-c22', floor: 2, code: 'C-22', name: 'Lecture Hall', wing: 'Prudhvi Block', type: 'classroom', x: 43.1, y: 39.2, corridorNodeId: 'f2_prudhvi' },

  { id: 'f2-d21', floor: 2, code: 'D-21', name: 'ECE Staff Room', wing: 'Teja Block', type: 'office', x: 50.0, y: 30.8, corridorNodeId: 'f2_teja' },
  { id: 'f2-d22', floor: 2, code: 'D-22', name: 'VLSI Room', wing: 'Teja Block', type: 'lab', x: 54.0, y: 35.6, corridorNodeId: 'f2_teja' },
  { id: 'f2-d23', floor: 2, code: 'D-23', name: 'DSP Lab', wing: 'Teja Block', type: 'lab', x: 58.6, y: 41.8, corridorNodeId: 'f2_teja' },
  { id: 'f2-lift', floor: 2, code: 'LIFT', name: 'Teja Block Lift', wing: 'Teja Block', type: 'lift', x: 60.8, y: 47.6, corridorNodeId: 'f2_lift', connectorGroupId: 'lift-teja', description: 'Connects First, Second, Third, and Fourth floors.' },

  { id: 'f2-stairs-e', floor: 2, code: 'ST-E', name: 'East Staircase Landing', wing: 'Teja–Varun', type: 'stairs', x: 65.5, y: 47.0, corridorNodeId: 'f2_stairs_e', connectorGroupId: 'stairs-east', description: 'Connects First Floor and Second Floor.' },
  { id: 'f2-e21a', floor: 2, code: 'E-21(A)', name: 'Gents Toilet', wing: 'Varun Block', type: 'washroom', x: 67.3, y: 43.2, corridorNodeId: 'f2_varun' },
  { id: 'f2-e21b', floor: 2, code: 'E-21(B)', name: 'Ladies Toilet', wing: 'Varun Block', type: 'washroom', x: 68.5, y: 41.6, corridorNodeId: 'f2_varun' },
  { id: 'f2-e22', floor: 2, code: 'E-22', name: 'LCS Room', wing: 'Varun Block', type: 'lab', x: 69.8, y: 39.2, corridorNodeId: 'f2_varun' },
  { id: 'f2-e23', floor: 2, code: 'E-23', name: 'Lecture Hall', wing: 'Varun Block', type: 'classroom', x: 73.1, y: 35.6, corridorNodeId: 'f2_varun' },
  { id: 'f2-e24', floor: 2, code: 'E-24', name: 'Lecture Hall', wing: 'Varun Block', type: 'classroom', x: 76.8, y: 30.8, corridorNodeId: 'f2_varun' },

  { id: 'f2-f21', floor: 2, code: 'F-21', name: 'Mech Staff Room', wing: 'Agni Block', type: 'office', x: 68.4, y: 67.5, corridorNodeId: 'f2_agni' },
  { id: 'f2-f22', floor: 2, code: 'F-22', name: 'Lecture Hall', wing: 'Agni Block', type: 'classroom', x: 73.2, y: 73.0, corridorNodeId: 'f2_agni' },
  { id: 'f2-f23', floor: 2, code: 'F-23', name: 'Lecture Hall', wing: 'Agni Block', type: 'classroom', x: 78.4, y: 78.6, corridorNodeId: 'f2_agni' },

  { id: 'f2-a21', floor: 2, code: 'A-21', name: 'CSE Staff Room-2', wing: 'Aakash Block', type: 'office', x: 31.3, y: 66.2, corridorNodeId: 'f2_aakash' },
  { id: 'f2-a22', floor: 2, code: 'A-22', name: 'Centre for Computing', wing: 'Aakash Block', type: 'lab', x: 28.4, y: 69.8, corridorNodeId: 'f2_aakash' },
  { id: 'f2-a23', floor: 2, code: 'A-23', name: 'Lecture Hall', wing: 'Aakash Block', type: 'classroom', x: 24.7, y: 74.2, corridorNodeId: 'f2_aakash' },
  { id: 'f2-a24', floor: 2, code: 'A-24', name: 'Lecture Hall', wing: 'Aakash Block', type: 'classroom', x: 20.6, y: 78.8, corridorNodeId: 'f2_aakash' },

  { id: 'f2-g02', floor: 2, code: 'G-02', name: 'Central Library (G-02)', wing: 'G-Block', type: 'library', x: 50.0, y: 73.2, corridorNodeId: 'f2_g', description: 'Main VIIT Central Library including Digital Library & Staff Area on the west wing.' },
  { id: 'f2-g02-dig', floor: 2, code: 'DIG-LIB', name: 'Digital Library & Staff Area', wing: 'G-Block', type: 'library', x: 39.6, y: 67.6, corridorNodeId: 'f2_g', description: 'Inside G-02 Library west wing.' },

  // ===================== THIRD FLOOR =====================
  { id: 'f3-b34', floor: 3, code: 'B-34', name: 'IQAC Office', wing: 'Vayu Block', type: 'office', x: 21.0, y: 23.8, corridorNodeId: 'f3_vayu' },
  { id: 'f3-b33', floor: 3, code: 'B-33', name: 'Lecture Hall', wing: 'Vayu Block', type: 'classroom', x: 25.2, y: 27.8, corridorNodeId: 'f3_vayu' },
  { id: 'f3-b32', floor: 3, code: 'B-32', name: 'Research Lab', wing: 'Vayu Block', type: 'lab', x: 29.0, y: 31.8, corridorNodeId: 'f3_vayu' },
  { id: 'f3-b31', floor: 3, code: 'B-31', name: 'Electrical Projects Lab', wing: 'Vayu Block', type: 'lab', x: 32.0, y: 35.8, corridorNodeId: 'f3_vayu' },
  { id: 'f3-ab03', floor: 3, code: 'AB-03', name: 'Lecture Hall', wing: 'Aakash–Vayu Connector', type: 'classroom', x: 29.8, y: 49.0, corridorNodeId: 'f3_hub_w' },

  { id: 'f3-c31', floor: 3, code: 'C-31', name: 'EEE Staff Room', wing: 'Prudhvi Block', type: 'office', x: 38.8, y: 38.6, corridorNodeId: 'f3_prudhvi' },
  { id: 'f3-c32', floor: 3, code: 'C-32', name: 'Power System Lab', wing: 'Prudhvi Block', type: 'lab', x: 43.2, y: 33.8, corridorNodeId: 'f3_prudhvi' },

  { id: 'f3-d31', floor: 3, code: 'D-31', name: 'ECE Staff Room', wing: 'Teja Block', type: 'office', x: 50.0, y: 24.8, corridorNodeId: 'f3_teja' },
  { id: 'f3-d32', floor: 3, code: 'D-32', name: 'Digital Communication Lab', wing: 'Teja Block', type: 'lab', x: 54.0, y: 29.2, corridorNodeId: 'f3_teja' },
  { id: 'f3-d33', floor: 3, code: 'D-33', name: 'IC / PDC Lab', wing: 'Teja Block', type: 'lab', x: 57.6, y: 33.4, corridorNodeId: 'f3_teja' },
  { id: 'f3-d34', floor: 3, code: 'D-34', name: 'EDC / ECA Lab', wing: 'Teja Block', type: 'lab', x: 61.2, y: 37.6, corridorNodeId: 'f3_teja' },
  { id: 'f3-lift', floor: 3, code: 'LIFT', name: 'Teja Block Lift', wing: 'Teja Block', type: 'lift', x: 61.2, y: 43.2, corridorNodeId: 'f3_lift', connectorGroupId: 'lift-teja', description: 'Connects First, Second, Third, and Fourth floors.' },

  { id: 'f3-e31', floor: 3, code: 'E-31', name: 'Lecture Hall', wing: 'Varun Block', type: 'classroom', x: 69.2, y: 36.2, corridorNodeId: 'f3_varun' },
  { id: 'f3-e32', floor: 3, code: 'E-32', name: 'Lecture Hall', wing: 'Varun Block', type: 'classroom', x: 72.8, y: 32.2, corridorNodeId: 'f3_varun' },
  { id: 'f3-e33', floor: 3, code: 'E-33', name: 'Lecture Hall', wing: 'Varun Block', type: 'classroom', x: 76.0, y: 28.8, corridorNodeId: 'f3_varun' },
  { id: 'f3-e34', floor: 3, code: 'E-34', name: 'Civil Staff Room', wing: 'Varun Block', type: 'office', x: 79.0, y: 24.8, corridorNodeId: 'f3_varun' },
  { id: 'f3-ef03', floor: 3, code: 'EF-03', name: 'Lecture Hall', wing: 'Varun–Agni Connector', type: 'classroom', x: 70.2, y: 49.0, corridorNodeId: 'f3_hub_e' },

  { id: 'f3-f31', floor: 3, code: 'F-31', name: 'Mech Staff Room', wing: 'Agni Block', type: 'office', x: 68.8, y: 61.4, corridorNodeId: 'f3_agni' },
  { id: 'f3-f32', floor: 3, code: 'F-32', name: 'Lecture Hall', wing: 'Agni Block', type: 'classroom', x: 72.6, y: 65.8, corridorNodeId: 'f3_agni' },
  { id: 'f3-f33', floor: 3, code: 'F-33', name: 'Lecture Hall', wing: 'Agni Block', type: 'classroom', x: 76.4, y: 70.0, corridorNodeId: 'f3_agni' },
  { id: 'f3-f34', floor: 3, code: 'F-34', name: 'Lecture Hall', wing: 'Agni Block', type: 'classroom', x: 80.2, y: 74.4, corridorNodeId: 'f3_agni' },

  { id: 'f3-a31', floor: 3, code: 'A-31', name: 'Lecture Hall', wing: 'Aakash Block', type: 'classroom', x: 31.8, y: 60.8, corridorNodeId: 'f3_aakash' },
  { id: 'f3-a32', floor: 3, code: 'A-32', name: 'Lecture Hall', wing: 'Aakash Block', type: 'classroom', x: 28.0, y: 65.0, corridorNodeId: 'f3_aakash' },
  { id: 'f3-a33', floor: 3, code: 'A-33', name: 'Lecture Hall', wing: 'Aakash Block', type: 'classroom', x: 24.0, y: 69.2, corridorNodeId: 'f3_aakash' },
  { id: 'f3-a34', floor: 3, code: 'A-34', name: 'Lecture Hall', wing: 'Aakash Block', type: 'classroom', x: 20.0, y: 73.8, corridorNodeId: 'f3_aakash' },

  { id: 'f3-g03', floor: 3, code: 'G-03', name: 'Aryabatta Center for Computing', wing: 'G-Block', type: 'facility', x: 50.0, y: 69.6, corridorNodeId: 'f3_g', description: 'Includes sections labeled Mark Zuckerberg, Edgar F. Codd (printed "EDGAR F. COOD"), Tim Berners-Lee, Larry Page, R&D Cell, Central Information System, James Gosling, and Dennis Ritchie.' },

  // ===================== FOURTH FLOOR =====================
  { id: 'f4-b44', floor: 4, code: 'B-44', name: 'Lecture Hall', wing: 'Vayu Block', type: 'classroom', x: 15.8, y: 24.8, corridorNodeId: 'f4_vayu' },
  { id: 'f4-b43', floor: 4, code: 'B-43', name: 'Lecture Hall', wing: 'Vayu Block', type: 'classroom', x: 19.3, y: 29.0, corridorNodeId: 'f4_vayu' },
  { id: 'f4-b42', floor: 4, code: 'B-42', name: 'Lecture Hall', wing: 'Vayu Block', type: 'classroom', x: 23.2, y: 33.4, corridorNodeId: 'f4_vayu' },
  { id: 'f4-b41b', floor: 4, code: 'B-41(B)', name: 'Ladies Toilets', wing: 'Vayu Block', type: 'washroom', x: 26.2, y: 36.8, corridorNodeId: 'f4_vayu' },
  { id: 'f4-b41a', floor: 4, code: 'B-41(A)', name: 'Gents Toilets', wing: 'Vayu Block', type: 'washroom', x: 27.6, y: 38.6, corridorNodeId: 'f4_vayu' },
  { id: 'f4-ab04', floor: 4, code: 'AB-04', name: 'Computer Programming Hall', wing: 'Aakash–Vayu Connector', type: 'lab', x: 25.4, y: 52.0, corridorNodeId: 'f4_hub_w' },

  { id: 'f4-c41', floor: 4, code: 'C-41', name: 'Electrical Circuits Lab', wing: 'Prudhvi Block', type: 'lab', x: 35.6, y: 41.6, corridorNodeId: 'f4_prudhvi' },
  { id: 'f4-c42', floor: 4, code: 'C-42', name: 'Electrical Measurements Lab', wing: 'Prudhvi Block', type: 'lab', x: 38.8, y: 38.0, corridorNodeId: 'f4_prudhvi' },
  { id: 'f4-c43', floor: 4, code: 'C-43', name: 'Control Systems Lab', wing: 'Prudhvi Block', type: 'lab', x: 41.8, y: 34.4, corridorNodeId: 'f4_prudhvi' },

  { id: 'f4-d41', floor: 4, code: 'D-41', name: 'Lecture Hall', wing: 'Teja Block', type: 'classroom', x: 49.4, y: 26.0, corridorNodeId: 'f4_teja' },
  { id: 'f4-d42', floor: 4, code: 'D-42', name: 'Lecture Hall', wing: 'Teja Block', type: 'classroom', x: 53.4, y: 30.8, corridorNodeId: 'f4_teja' },
  { id: 'f4-d43', floor: 4, code: 'D-43', name: 'Lecture Hall', wing: 'Teja Block', type: 'classroom', x: 57.4, y: 35.4, corridorNodeId: 'f4_teja' },
  { id: 'f4-d44', floor: 4, code: 'D-44', name: 'Lecture Hall', wing: 'Teja Block', type: 'classroom', x: 61.4, y: 40.0, corridorNodeId: 'f4_teja' },
  { id: 'f4-lift', floor: 4, code: 'LIFT', name: 'Teja Block Lift', wing: 'Teja Block', type: 'lift', x: 62.5, y: 45.6, corridorNodeId: 'f4_lift', connectorGroupId: 'lift-teja', description: 'Connects First, Second, Third, and Fourth floors.' },

  { id: 'f4-e41a', floor: 4, code: 'E-41(A)', name: 'Gents Toilet', wing: 'Varun Block', type: 'washroom', x: 71.4, y: 39.8, corridorNodeId: 'f4_varun' },
  { id: 'f4-e41b', floor: 4, code: 'E-41(B)', name: 'Ladies Toilet', wing: 'Varun Block', type: 'washroom', x: 72.8, y: 38.2, corridorNodeId: 'f4_varun' },
  { id: 'f4-e42', floor: 4, code: 'E-42', name: 'Lecture Hall', wing: 'Varun Block', type: 'classroom', x: 75.8, y: 34.4, corridorNodeId: 'f4_varun' },
  { id: 'f4-e43', floor: 4, code: 'E-43', name: 'Lecture Hall', wing: 'Varun Block', type: 'classroom', x: 79.2, y: 30.8, corridorNodeId: 'f4_varun' },
  { id: 'f4-e44', floor: 4, code: 'E-44', name: 'Civil Staff Room-2', wing: 'Varun Block', type: 'office', x: 83.2, y: 26.8, corridorNodeId: 'f4_varun' },
  { id: 'f4-ef04', floor: 4, code: 'EF-04', name: 'Drawing Hall', wing: 'Varun–Agni Connector', type: 'facility', x: 73.2, y: 53.6, corridorNodeId: 'f4_hub_e' },

  { id: 'f4-f41', floor: 4, code: 'F-41', name: 'Lecture Hall', wing: 'Agni Block', type: 'classroom', x: 71.8, y: 68.0, corridorNodeId: 'f4_agni' },
  { id: 'f4-f42', floor: 4, code: 'F-42', name: 'Lecture Hall', wing: 'Agni Block', type: 'classroom', x: 75.6, y: 72.4, corridorNodeId: 'f4_agni' },
  { id: 'f4-f43', floor: 4, code: 'F-43', name: 'Lecture Hall', wing: 'Agni Block', type: 'classroom', x: 79.6, y: 77.2, corridorNodeId: 'f4_agni' },
  { id: 'f4-f44', floor: 4, code: 'F-44', name: 'Lecture Hall', wing: 'Agni Block', type: 'classroom', x: 84.4, y: 82.4, corridorNodeId: 'f4_agni' },

  { id: 'f4-a41', floor: 4, code: 'A-41', name: 'IT Staff Room', wing: 'Aakash Block', type: 'office', x: 27.6, y: 65.4, corridorNodeId: 'f4_aakash' },
  { id: 'f4-a42', floor: 4, code: 'A-42', name: 'Lecture Hall', wing: 'Aakash Block', type: 'classroom', x: 23.0, y: 70.4, corridorNodeId: 'f4_aakash' },
  { id: 'f4-a43-printed-e43', floor: 4, code: 'E-43', name: 'Lecture Hall (Aakash wing)', wing: 'Aakash Block', type: 'classroom', x: 18.2, y: 75.4, corridorNodeId: 'f4_aakash', description: 'Printed as "E-43" on the physical Fourth Floor board (Aakash Block).' },
  { id: 'f4-a44-printed-e44', floor: 4, code: 'E-44', name: 'Lecture Hall (Aakash wing)', wing: 'Aakash Block', type: 'classroom', x: 13.4, y: 80.8, corridorNodeId: 'f4_aakash', description: 'Printed as "E-44" on the physical Fourth Floor board (Aakash Block).' },

  { id: 'f4-g04', floor: 4, code: 'G-04', name: 'Abdul Kalam Center for National Building', wing: 'G-Block', type: 'facility', x: 48.8, y: 76.2, corridorNodeId: 'f4_g', description: 'Includes Board Room & Meeting Hall on the east side.' },
  { id: 'f4-g04-board', floor: 4, code: 'BOARD', name: 'Board Room & Meeting Hall', wing: 'G-Block', type: 'office', x: 60.6, y: 67.6, corridorNodeId: 'f4_g', description: 'East side of G-04 Abdul Kalam Center for National Building.' },
];

export const DEFAULT_INDOOR_START_ID = 'f1-lift';

export function getIndoorHotspotById(id: string): IndoorHotspot | undefined {
  return INDOOR_HOTSPOTS.find((h) => h.id === id);
}

export function getFloorPlanMeta(floor: FloorNumber): FloorPlanMeta {
  return ACADEMIC_BLOCK_FLOORS.find((f) => f.floor === floor) ?? ACADEMIC_BLOCK_FLOORS[0];
}
