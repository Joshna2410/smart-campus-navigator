import { CampusBuilding } from '../types/campus';

export type VisitorGroupId =
  | 'entrance-parking'
  | 'academic'
  | 'food'
  | 'library'
  | 'hostels'
  | 'other';

export interface VisitorLocationMeta {
  friendlyName: string;
  officialName: string;
  shortDescription: string;
  group: VisitorGroupId;
}

export const VISITOR_GROUP_ORDER: VisitorGroupId[] = [
  'entrance-parking',
  'academic',
  'food',
  'library',
  'hostels',
  'other',
];

export const VISITOR_GROUP_LABELS: Record<VisitorGroupId, string> = {
  'entrance-parking': 'Main Entrance and Parking',
  academic: 'Academic Buildings',
  food: 'Food and Refreshments',
  library: 'Library and Learning',
  hostels: 'Hostels',
  other: 'Other Campus Facilities',
};

/**
 * Plain-language visitor labels layered on top of existing verified campus IDs.
 * Preserves official names, IDs, coordinates, and route data untouched.
 * Contains ZERO invented services, timings, or facilities.
 */
export const VISITOR_LOCATION_LABELS: Record<string, VisitorLocationMeta> = {
  'hst-s': {
    friendlyName: 'Main Campus Gate',
    officialName: 'Main Entrance',
    shortDescription: 'This is the main entrance gate into the VIIT campus.',
    group: 'entrance-parking',
  },
  'parking-area': {
    friendlyName: 'Visitor Parking',
    officialName: 'Parking Area',
    shortDescription: 'This is the shaded two-wheeler and vehicle parking area near the main gate.',
    group: 'entrance-parking',
  },
  adm: {
    friendlyName: 'Main Academic & Admin Building',
    officialName: 'VIIT Main Block & Admin Office',
    shortDescription: 'This is the central campus building for administration, offices, and lecture rooms.',
    group: 'academic',
  },
  eng: {
    friendlyName: 'Dharithri Academic Building',
    officialName: 'Dharithri Block',
    shortDescription: 'This building houses engineering classrooms and department spaces.',
    group: 'academic',
  },
  csl: {
    friendlyName: 'Engineering Labs & Workshops',
    officialName: 'Mechanical and Civil Laboratories',
    shortDescription: 'This area houses practical laboratories and workshops for Mechanical and Civil Engineering.',
    group: 'academic',
  },
  can: {
    friendlyName: 'Campus Dining Area',
    officialName: 'Annapoorna Cafeteria',
    shortDescription: 'This is the campus food and refreshments area.',
    group: 'food',
  },
  lib: {
    friendlyName: 'Campus Library',
    officialName: 'Central Library',
    shortDescription: 'This is the central library and reading space inside the Main Block.',
    group: 'library',
  },
  hum: {
    friendlyName: 'Seminar and Event Halls',
    officialName: 'Seminar Halls',
    shortDescription: 'This area is used for guest lectures, workshops, seminars, and campus events.',
    group: 'library',
  },
  'hst-n': {
    friendlyName: 'Girls Hostel',
    officialName: 'Ladies Hostel',
    shortDescription: 'This is the residential hostel building for female students.',
    group: 'hostels',
  },
  phy: {
    friendlyName: 'Campus Solar Park',
    officialName: 'Solar Park',
    shortDescription: 'This is the renewable-energy solar installation on the Main Block east wing.',
    group: 'other',
  },
  aud: {
    friendlyName: 'Main Sports Ground',
    officialName: 'VIIT Ground',
    shortDescription: 'This is the large open ground for cricket, football, track events, and gatherings.',
    group: 'other',
  },
  'ground-2': {
    friendlyName: 'Kho-Kho & Kabaddi Ground',
    officialName: 'Ground 2',
    shortDescription: 'This is the outdoor ground for kho-kho, kabaddi, and traditional games.',
    group: 'other',
  },
  'ground-3': {
    friendlyName: 'Volleyball & Kabaddi Ground',
    officialName: 'Ground 3',
    shortDescription: 'This is the outdoor ground used for kabaddi and volleyball.',
    group: 'other',
  },
  'ground-4': {
    friendlyName: 'Basketball & Assembly Ground',
    officialName: 'Ground 4',
    shortDescription: 'This is the open ground for basketball, volleyball, and college assemblies.',
    group: 'other',
  },
};

export function getVisitorLabel(building: CampusBuilding): VisitorLocationMeta {
  const mapped = VISITOR_LOCATION_LABELS[building.id];
  if (mapped) return mapped;
  return {
    friendlyName: building.name,
    officialName: building.name,
    shortDescription: building.description,
    group: 'other',
  };
}
