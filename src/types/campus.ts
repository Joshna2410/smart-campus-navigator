export type LocationCategory =
  | 'library'
  | 'classroom'
  | 'lab'
  | 'canteen'
  | 'hostel'
  | 'auditorium'
  | 'administration';

export interface CategoryMeta {
  id: LocationCategory;
  label: string;
  shortLabel: string;
  color: string;
  softBg: string;
  textColor: string;
  borderColor: string;
}

export interface CampusBuilding {
  id: string;
  name: string;
  shortCode: string;
  category: LocationCategory;
  description: string;
  latitude: number;
  longitude: number;
  entryNodeId: string;
  openingHours: string;
  floors: number;
  capacity: string;
  status: 'Open' | 'Quiet' | 'Busy' | '24/7';
  facilities: string[];
  rooms: string[];
  imageUrl: string;
  footprint: [number, number][];
}

export interface RouteNode {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  type: 'entrance' | 'junction' | 'plaza';
}

export interface RouteEdge {
  id: string;
  from: string;
  to: string;
  distanceMeters: number;
  pathName: string;
  covered?: boolean;
}

export interface RouteStep {
  index: number;
  instruction: string;
  detail: string;
  distanceMeters: number;
  maneuver: 'start' | 'straight' | 'left' | 'right' | 'arrive';
}

export interface RouteResult {
  found: boolean;
  start: CampusBuilding;
  end: CampusBuilding;
  nodes: RouteNode[];
  coordinates: [number, number][];
  totalDistanceMeters: number;
  estimatedMinutes: number;
  coveredCount: number;
  steps: RouteStep[];
  error?: string;
}

export type MapStyleMode = 'twin' | 'osm' | 'dark';

export interface PanoramaHotspot {
  id: string;
  buildingId: string;
  xPercent: number; // 0..100 horizontal position inside panoramic canvas
  yPercent: number; // 0..100 vertical position inside panoramic canvas
  label: string;
  hint: string;
  kind: 'building' | 'scene' | 'facility';
  targetSceneId?: string;
}

export interface PanoramaScene {
  id: string;
  buildingId: string;
  title: string;
  locationTag: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  compassOrigin: number; // degrees at center (0 = N, 90 = E, 180 = S, 270 = W)
  simulatedNotice: string;
  initialYaw: number; // -1..1
  initialPitch: number; // -1..1
  hotspots: PanoramaHotspot[];
  /** Uses wide horizontal stitched panorama viewer instead of simulated spherical pan when set */
  viewerMode?: 'simulated' | 'horizontal-panorama';
}
