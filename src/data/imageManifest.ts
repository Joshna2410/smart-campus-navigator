import officialStatus from './officialImagesStatus.json';

export type ImageReuseStatus = 'verified-official' | 'awaiting-permission' | 'simulated-fallback';

export type CampusAssetRole = 'campus-map' | 'primary' | 'gallery' | 'thumbnail';

export interface ActiveOfficialAsset {
  localPath: string;
  mime: string;
  bytes: number;
  width: number;
  height: number;
  approvedBy: string;
  approvedDate: string;
  attribution: string;
  sourcePage: string;
}

export interface DiscoveredCampusAsset {
  id: string;
  locationId: string;
  role: CampusAssetRole;
  locationName: string;
  officialFilename: string;
  officialPath: string;
  sourcePage: string;
  hotspotPercent: { x: number; y: number } | null;
  expectedMime: 'image/jpeg' | 'image/png';
  isTrue360Panorama: boolean;
}

export interface CampusImageEntry {
  id: string;
  locationName: string;
  /** Primary official asset ID inside ALL_DISCOVERED_ASSETS */
  primaryAssetId: string;
  /** Additional gallery asset IDs (e.g., cafeteria 2/3, academic infrastructure 1/2) */
  galleryAssetIds: string[];
  /** Target local path under public/images/official/ for approved VIIT photos */
  officialPath: string;
  /** Existing local simulated architectural fallback (never hotlinked) */
  fallbackPath: string;
  /** Computed dynamically from officialImagesStatus.json */
  status: ImageReuseStatus;
  sourcePage: string;
  attribution: string;
  isTrue360Panorama: boolean;
}

export const OFFICIAL_COPYRIGHT_NOTICE =
  "© 2026 Vignan's Institute of Information Technology. All Rights Reserved.";

export const GLOBAL_FALLBACK_IMAGE = '/images/campus-overview.jpg';

/**
 * Complete catalog of all 23 real VIIT campus image assets discovered from
 * https://vignaniit.edu.in/ (SPA bundle inspection on 2026-12-29).
 *
 * IMPORTANT: Original remote URLs live ONLY in `scripts/approved-images.config.json`
 * so the frontend never hotlinks copyrighted assets without written permission.
 */
export const ALL_DISCOVERED_ASSETS: DiscoveredCampusAsset[] = [
  {
    id: 'campus-drone-map',
    locationId: 'campus-map',
    role: 'campus-map',
    locationName: 'Aerial Campus Map (Explore Our Campus Drone View)',
    officialFilename: 'campus-map.png',
    officialPath: '/images/official/campus-map.png',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: null,
    expectedMime: 'image/png',
    isTrue360Panorama: false,
  },
  {
    id: 'dharithri-block',
    locationId: 'eng',
    role: 'primary',
    locationName: 'Dharithri Block',
    officialFilename: 'dharithri-block.jpg',
    officialPath: '/images/official/dharithri-block.jpg',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 33.7, y: 50.4 },
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'viit-ground',
    locationId: 'aud',
    role: 'primary',
    locationName: 'VIIT Ground',
    officialFilename: 'viit-ground.jpg',
    officialPath: '/images/official/viit-ground.jpg',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 33.3, y: 60.6 },
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'main-block',
    locationId: 'adm',
    role: 'primary',
    locationName: 'VIIT Main Block',
    officialFilename: 'main-block.jpg',
    officialPath: '/images/official/main-block.jpg',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 58.0, y: 59.0 },
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'ladies-hostel',
    locationId: 'hst-n',
    role: 'primary',
    locationName: 'Ladies Hostel',
    officialFilename: 'ladies-hostel.jpg',
    officialPath: '/images/official/ladies-hostel.jpg',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 50.9, y: 50.1 },
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'solar-park',
    locationId: 'phy',
    role: 'primary',
    locationName: "Vignan's Solar Park",
    officialFilename: 'solar-park.jpg',
    officialPath: '/images/official/solar-park.jpg',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 66.1, y: 55.5 },
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'main-entrance',
    locationId: 'hst-s',
    role: 'primary',
    locationName: 'Main Entrance',
    officialFilename: 'main-entrance.png',
    officialPath: '/images/official/main-entrance.png',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 45.6, y: 95.7 },
    expectedMime: 'image/png',
    isTrue360Panorama: false,
  },
  {
    id: 'ground-2',
    locationId: 'ground-2',
    role: 'primary',
    locationName: 'Ground 2 (Kho-kho, Kabaddi & Small Games)',
    officialFilename: 'ground-2.png',
    officialPath: '/images/official/ground-2.png',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 68.6, y: 74.8 },
    expectedMime: 'image/png',
    isTrue360Panorama: false,
  },
  {
    id: 'ground-3',
    locationId: 'ground-3',
    role: 'primary',
    locationName: 'Ground 3 (Kabaddi & Volleyball)',
    officialFilename: 'ground-3.png',
    officialPath: '/images/official/ground-3.png',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 79.5, y: 63.0 },
    expectedMime: 'image/png',
    isTrue360Panorama: false,
  },
  {
    id: 'ground-4',
    locationId: 'ground-4',
    role: 'primary',
    locationName: 'Ground 4 (Basketball, Volleyball & Assemblies)',
    officialFilename: 'ground-4.png',
    officialPath: '/images/official/ground-4.png',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 50.5, y: 82.0 },
    expectedMime: 'image/png',
    isTrue360Panorama: false,
  },
  {
    id: 'temple',
    locationId: 'temple',
    role: 'primary',
    locationName: 'Temple (Vinayaka Temple)',
    officialFilename: 'temple.png',
    officialPath: '/images/official/temple.png',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 9.5, y: 83.0 },
    expectedMime: 'image/png',
    isTrue360Panorama: false,
  },
  {
    id: 'parking-area',
    locationId: 'parking-area',
    role: 'primary',
    locationName: 'Parking Area',
    officialFilename: 'parking-area.png',
    officialPath: '/images/official/parking-area.png',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 32.5, y: 83.0 },
    expectedMime: 'image/png',
    isTrue360Panorama: false,
  },
  {
    id: 'mech-civil-labs',
    locationId: 'csl',
    role: 'primary',
    locationName: 'Mechanical & Civil Laboratories',
    officialFilename: 'laboratories.png',
    officialPath: '/images/official/laboratories.png',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: { x: 16.5, y: 60.0 },
    expectedMime: 'image/png',
    isTrue360Panorama: false,
  },
  {
    id: 'cafeteria-1',
    locationId: 'can',
    role: 'primary',
    locationName: 'Cafeteria (Annapoorna) — View 1',
    officialFilename: 'cafeteria-1.jpg',
    officialPath: '/images/official/cafeteria-1.jpg',
    sourcePage: 'https://vignaniit.edu.in/cafeteria',
    hotspotPercent: null,
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'cafeteria-2',
    locationId: 'can',
    role: 'gallery',
    locationName: 'Cafeteria (Annapoorna) — View 2',
    officialFilename: 'cafeteria-2.jpg',
    officialPath: '/images/official/cafeteria-2.jpg',
    sourcePage: 'https://vignaniit.edu.in/cafeteria',
    hotspotPercent: null,
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'cafeteria-3',
    locationId: 'can',
    role: 'gallery',
    locationName: 'Cafeteria (Annapoorna) — View 3',
    officialFilename: 'cafeteria-3.jpg',
    officialPath: '/images/official/cafeteria-3.jpg',
    sourcePage: 'https://vignaniit.edu.in/cafeteria',
    hotspotPercent: null,
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'academic-infra-1',
    locationId: 'eng',
    role: 'gallery',
    locationName: 'Academic Infrastructure Facilities',
    officialFilename: 'academic-infra-1.jpg',
    officialPath: '/images/official/academic-infra-1.jpg',
    sourcePage: 'https://vignaniit.edu.in/academic-infrastructure',
    hotspotPercent: null,
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'academic-infra-2',
    locationId: 'eng',
    role: 'gallery',
    locationName: 'Academic Infrastructure Classroom View',
    officialFilename: 'academic-infra-2.jpg',
    officialPath: '/images/official/academic-infra-2.jpg',
    sourcePage: 'https://vignaniit.edu.in/academic-infrastructure',
    hotspotPercent: null,
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'central-library-feedback',
    locationId: 'lib',
    role: 'primary',
    locationName: 'Central Library (Feedback Card)',
    officialFilename: 'central-library.jpg',
    officialPath: '/images/official/central-library.jpg',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: null,
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'cafeteria-feedback',
    locationId: 'can',
    role: 'gallery',
    locationName: 'Canteen (Feedback Card)',
    officialFilename: 'cafeteria-feedback.jpg',
    officialPath: '/images/official/cafeteria-feedback.jpg',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: null,
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'hostel-feedback-thumb',
    locationId: 'hst-n',
    role: 'thumbnail',
    locationName: 'Hostel (Feedback Thumbnail)',
    officialFilename: 'hostel-feedback-thumb.jpg',
    officialPath: '/images/official/hostel-feedback-thumb.jpg',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: null,
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'sports-feedback-thumb',
    locationId: 'aud',
    role: 'thumbnail',
    locationName: 'Sports (Feedback Thumbnail)',
    officialFilename: 'sports-feedback-thumb.jpg',
    officialPath: '/images/official/sports-feedback-thumb.jpg',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: null,
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
  {
    id: 'transport-feedback-thumb',
    locationId: 'hst-s',
    role: 'thumbnail',
    locationName: 'Transport (Feedback Thumbnail)',
    officialFilename: 'transport-feedback-thumb.jpg',
    officialPath: '/images/official/transport-feedback-thumb.jpg',
    sourcePage: 'https://vignaniit.edu.in/',
    hotspotPercent: null,
    expectedMime: 'image/jpeg',
    isTrue360Panorama: false,
  },
];

const ACTIVE_ASSETS = (officialStatus.assets ?? {}) as Record<string, ActiveOfficialAsset>;

function getAssetEntry(assetId: string): ActiveOfficialAsset | null {
  return ACTIVE_ASSETS[assetId] ?? null;
}

function makeManifestEntry(
  id: string,
  locationName: string,
  primaryAssetId: string,
  fallbackPath: string,
  sourcePage: string,
  galleryAssetIds: string[] = []
): CampusImageEntry {
  const asset = ALL_DISCOVERED_ASSETS.find((a) => a.id === primaryAssetId);
  const active = getAssetEntry(primaryAssetId);
  return {
    id,
    locationName,
    primaryAssetId,
    galleryAssetIds,
    officialPath: asset?.officialPath ?? `/images/official/${id}.jpg`,
    fallbackPath,
    status: active ? 'verified-official' : 'awaiting-permission',
    sourcePage: active?.sourcePage ?? asset?.sourcePage ?? sourcePage,
    attribution: active
      ? active.attribution
      : 'Simulated architectural preview · Official VIIT photo awaiting reuse permission',
    isTrue360Panorama: false,
  };
}

/**
 * Location-level image manifest wired to Dashboard cards, Locations Directory,
 * Location Details panel, and simulated 360° Explorer previews.
 * Flipping `"approved": true` in `scripts/approved-images.config.json` and running
 * `npm.cmd run images:sync` activates approved official images here automatically.
 */
export const CAMPUS_IMAGE_MANIFEST: Record<string, CampusImageEntry> = {
  lib: makeManifestEntry(
    'lib',
    'Central Library',
    'central-library-feedback',
    '/images/library-panorama.jpg',
    'https://vignaniit.edu.in/library'
  ),
  eng: makeManifestEntry(
    'eng',
    'Dharithri Block',
    'dharithri-block',
    '/images/engineering-hall.jpg',
    'https://vignaniit.edu.in/academic-infrastructure',
    ['academic-infra-1', 'academic-infra-2']
  ),
  hum: makeManifestEntry(
    'hum',
    'Seminar Halls',
    'main-block',
    '/images/auditorium-plaza.jpg',
    'https://vignaniit.edu.in/academic-infrastructure'
  ),
  csl: makeManifestEntry(
    'csl',
    'Mechanical and Civil Laboratories',
    'mech-civil-labs',
    '/images/cs-lab.jpg',
    'https://vignaniit.edu.in/'
  ),
  phy: makeManifestEntry(
    'phy',
    "Vignan's Solar Park",
    'solar-park',
    '/images/campus-overview.jpg',
    'https://vignaniit.edu.in/'
  ),
  can: makeManifestEntry(
    'can',
    'Cafeteria Zone (Annapoorna)',
    'cafeteria-1',
    '/images/food-court.jpg',
    'https://vignaniit.edu.in/cafeteria',
    ['cafeteria-2', 'cafeteria-3', 'cafeteria-feedback']
  ),
  'hst-n': makeManifestEntry(
    'hst-n',
    'Ladies Hostel',
    'ladies-hostel',
    '/images/campus-overview.jpg',
    'https://vignaniit.edu.in/hostels',
    ['hostel-feedback-thumb']
  ),
  'hst-s': makeManifestEntry(
    'hst-s',
    'Main Entrance',
    'main-entrance',
    '/images/engineering-hall.jpg',
    'https://vignaniit.edu.in/',
    ['transport-feedback-thumb']
  ),
  aud: makeManifestEntry(
    'aud',
    'VIIT Ground',
    'viit-ground',
    '/images/auditorium-plaza.jpg',
    'https://vignaniit.edu.in/',
    ['sports-feedback-thumb']
  ),
  adm: makeManifestEntry(
    'adm',
    'VIIT Main Block & Admin Office',
    'main-block',
    '/images/engineering-hall.jpg',
    'https://vignaniit.edu.in/'
  ),
  'ground-2': makeManifestEntry(
    'ground-2',
    'Ground 2 (Kho-kho, Kabaddi & Small Games)',
    'ground-2',
    '/images/auditorium-plaza.jpg',
    'https://vignaniit.edu.in/'
  ),
  'ground-3': makeManifestEntry(
    'ground-3',
    'Ground 3 (Kabaddi & Volleyball)',
    'ground-3',
    '/images/auditorium-plaza.jpg',
    'https://vignaniit.edu.in/'
  ),
  'ground-4': makeManifestEntry(
    'ground-4',
    'Ground 4 (Basketball, Volleyball & Assemblies)',
    'ground-4',
    '/images/auditorium-plaza.jpg',
    'https://vignaniit.edu.in/'
  ),
  temple: makeManifestEntry(
    'temple',
    'Temple (Vinayaka Temple)',
    'temple',
    '/images/campus-overview.jpg',
    'https://vignaniit.edu.in/'
  ),
  'parking-area': makeManifestEntry(
    'parking-area',
    'Parking Area',
    'parking-area',
    '/images/campus-overview.jpg',
    'https://vignaniit.edu.in/'
  ),
};

/**
 * Local campus aerial overview image placed inside `public/images/official/campus-map.png`.
 * Present locally for prototype evaluation; copyright permission is NOT automatically marked approved.
 */
export const LOCAL_CAMPUS_MAP_PATH = '/images/official/campus-map.png';

export interface LocalUploadedPhoto {
  locationId: string;
  assetId: string;
  filename: string;
  localPath: string;
  mime: 'image/jpeg' | 'image/png';
  bytes: number;
  width: number;
  height: number;
  verifiedDepiction: string;
  sourcePage: string;
}

/**
 * Visually verified local photographs uploaded into `public/images/official/`.
 * Keyed strictly by `locationId` so unrelated entries (e.g., Seminar Halls `hum`)
 * never falsely display an exterior photo of another space.
 * Copyright reuse permission is NOT automatically marked approved.
 */
export const LOCAL_UPLOADED_PHOTOS: Record<string, LocalUploadedPhoto> = {
  eng: {
    locationId: 'eng',
    assetId: 'dharithri-block',
    filename: 'dharithri-block.jpeg',
    localPath: '/images/official/dharithri-block.jpeg',
    mime: 'image/jpeg',
    bytes: 677728,
    width: 4032,
    height: 3024,
    verifiedDepiction: 'Exterior facade showing blue "DHARITHRI" signboard overlooking campus ground',
    sourcePage: 'https://vignaniit.edu.in/',
  },
  adm: {
    locationId: 'adm',
    assetId: 'main-block',
    filename: 'main-block.jpeg',
    localPath: '/images/official/main-block.jpeg',
    mime: 'image/jpeg',
    bytes: 839779,
    width: 4032,
    height: 3024,
    verifiedDepiction: 'Exterior blue-and-white colonnade courtyard with "VIGNAN" rooftop signage',
    sourcePage: 'https://vignaniit.edu.in/',
  },
  'hst-n': {
    locationId: 'hst-n',
    assetId: 'ladies-hostel',
    filename: 'ladies-hostel.jpeg',
    localPath: '/images/official/ladies-hostel.jpeg',
    mime: 'image/jpeg',
    bytes: 1110973,
    width: 4032,
    height: 3024,
    verifiedDepiction: 'Multi-story white residential hostel building with green hillside behind (matches official hostel.jpeg byte size)',
    sourcePage: 'https://vignaniit.edu.in/hostels',
  },
  phy: {
    locationId: 'phy',
    assetId: 'solar-park',
    filename: 'solar-park.jpg',
    localPath: '/images/official/solar-park.jpg',
    mime: 'image/jpeg',
    bytes: 1448381,
    width: 4032,
    height: 2268,
    verifiedDepiction: 'Rooftop solar photovoltaic panel arrays overlooking campus valley',
    sourcePage: 'https://vignaniit.edu.in/',
  },
  'hst-s': {
    locationId: 'hst-s',
    assetId: 'main-entrance',
    filename: 'main-enterance.png',
    localPath: '/images/official/main-enterance.png',
    mime: 'image/png',
    bytes: 1732711,
    width: 1600,
    height: 720,
    verifiedDepiction: 'Main entrance gate arch reading "VIGNAN\'S INSTITUTE OF INFORMATION TECHNOLOGY (AUTONOMOUS)"',
    sourcePage: 'https://vignaniit.edu.in/',
  },
  temple: {
    locationId: 'temple',
    assetId: 'temple',
    filename: 'vinayaka-temple.PNG',
    localPath: '/images/official/vinayaka-temple.PNG',
    mime: 'image/png',
    bytes: 539072,
    width: 553,
    height: 437,
    verifiedDepiction: 'Campus Vinayaka Temple shrine surrounded by trees',
    sourcePage: 'https://vignaniit.edu.in/',
  },
  'ground-2': {
    locationId: 'ground-2',
    assetId: 'ground-2',
    filename: 'ground-2.png',
    localPath: '/images/official/ground-2.png',
    mime: 'image/png',
    bytes: 2359940,
    width: 1600,
    height: 720,
    verifiedDepiction: 'Aerial view of open outdoor ground beside blue-white academic wing and bus lane (exact byte match to official ground-2)',
    sourcePage: 'https://vignaniit.edu.in/',
  },
  'ground-3': {
    locationId: 'ground-3',
    assetId: 'ground-3',
    filename: 'ground-3.png',
    localPath: '/images/official/ground-3.png',
    mime: 'image/png',
    bytes: 2256866,
    width: 1600,
    height: 720,
    verifiedDepiction: 'Aerial view of outdoor sports ground next to blue-white block, hillside, and east bus lane (exact byte match to official ground-3)',
    sourcePage: 'https://vignaniit.edu.in/',
  },
  'ground-4': {
    locationId: 'ground-4',
    assetId: 'ground-4',
    filename: 'ground-4.png',
    localPath: '/images/official/ground-4.png',
    mime: 'image/png',
    bytes: 2327607,
    width: 1600,
    height: 720,
    verifiedDepiction: 'Aerial view over flagpole assembly plaza toward grass field, blue/yellow basketball court, and volleyball court (exact byte match to official ground-4)',
    sourcePage: 'https://vignaniit.edu.in/',
  },
  csl: {
    locationId: 'csl',
    assetId: 'mech-civil-labs',
    filename: 'mechanical-civil-labs.PNG',
    localPath: '/images/official/mechanical-civil-labs.PNG',
    mime: 'image/png',
    bytes: 1428426,
    width: 1215,
    height: 570,
    verifiedDepiction: 'Exterior workshop shed yard with stripped vehicle frame and red car behind VIIT transport sign (exact byte match to official mc.PNG)',
    sourcePage: 'https://vignaniit.edu.in/',
  },
  'parking-area': {
    locationId: 'parking-area',
    assetId: 'parking-area',
    filename: 'parking-area.PNG',
    localPath: '/images/official/parking-area.PNG',
    mime: 'image/png',
    bytes: 1407089,
    width: 1210,
    height: 520,
    verifiedDepiction: 'Shaded student two-wheeler and motorcycle parking lot under campus trees (exact byte match to official Parking Slot.PNG)',
    sourcePage: 'https://vignaniit.edu.in/',
  },
  can: {
    locationId: 'can',
    assetId: 'cafeteria-3',
    filename: 'canteen.jpeg',
    localPath: '/images/official/canteen.jpeg',
    mime: 'image/jpeg',
    bytes: 81587,
    width: 1068,
    height: 610,
    verifiedDepiction: 'Entrance signboard reading "VIGNAN ANNAPURNA CANTEEN" beside dining archway (exact byte match to official canteen3.jpeg)',
    sourcePage: 'https://vignaniit.edu.in/cafeteria',
  },
  lib: {
    locationId: 'lib',
    assetId: 'central-library-feedback',
    filename: 'library.jpg',
    localPath: '/images/official/library.jpg',
    mime: 'image/jpeg',
    bytes: 37881,
    width: 596,
    height: 335,
    verifiedDepiction: 'Interior Central Library reading hall with study tables, bookshelves, signage, and students studying (lower-resolution local copy; does not match Feedback/lib.jpg byte count)',
    sourcePage: 'https://vignaniit.edu.in/library',
  },
  hum: {
    locationId: 'hum',
    assetId: 'seminar-halls-local',
    filename: 'seminar-halls.jpg',
    localPath: '/images/official/seminar-halls.jpg',
    mime: 'image/jpeg',
    bytes: 37928,
    width: 548,
    height: 364,
    verifiedDepiction: 'Indoor VIIT Seminar Hall during an event with stage backdrop reading "VIGNAN\'S INSTITUTE OF INFORMATION TECHNOLOGY", lectern, display screen, and seated audience (lower-resolution local copy)',
    sourcePage: 'https://vignaniit.edu.in/academic-infrastructure',
  },
  aud: {
    locationId: 'aud',
    assetId: 'viit-ground',
    filename: 'ground.jpeg',
    localPath: '/images/official/ground.jpeg',
    mime: 'image/jpeg',
    bytes: 256021,
    width: 1053,
    height: 623,
    verifiedDepiction: 'Outdoor VIIT sports ground showing grass field, basketball court, and volleyball courts with VSEZ sheds and hills behind (note: shares same court view area as ground-4.png; differs from official 944,914 B ground.jpeg)',
    sourcePage: 'https://vignaniit.edu.in/',
  },
};

/** Resolves the aerial drone campus overview image (never hotlinks external URLs) */
export function resolveCampusMapImage(): {
  src: string;
  fallbackSrc: string;
  isOfficial: boolean;
  isLocalFile: boolean;
  status: ImageReuseStatus;
  sourcePage: string;
  attribution: string;
  officialFilename: string;
  dimensions: { width: number; height: number } | null;
} {
  const active = getAssetEntry('campus-drone-map');
  if (active) {
    return {
      src: active.localPath,
      fallbackSrc: GLOBAL_FALLBACK_IMAGE,
      isOfficial: true,
      isLocalFile: true,
      status: 'verified-official',
      sourcePage: active.sourcePage,
      attribution: active.attribution,
      officialFilename: 'campus-map.png',
      dimensions: { width: active.width, height: active.height },
    };
  }
  return {
    src: LOCAL_CAMPUS_MAP_PATH,
    fallbackSrc: GLOBAL_FALLBACK_IMAGE,
    isOfficial: false,
    isLocalFile: true,
    status: 'awaiting-permission',
    sourcePage: 'https://vignaniit.edu.in/',
    attribution:
      `${OFFICIAL_COPYRIGHT_NOTICE} — Local prototype copy (reuse permission NOT confirmed; not for public redistribution).`,
    officialFilename: 'campus-map.png',
    dimensions: { width: 1920, height: 1007 },
  };
}

/** Resolves the active local image path without hotlinking external copyrighted URLs */
export function resolveLocationImage(buildingId: string): {
  src: string;
  fallbackSrc: string;
  isOfficial: boolean;
  isLocalPhoto: boolean;
  status: ImageReuseStatus;
  sourcePage: string;
  attribution: string;
  primaryAssetId: string | null;
  filename: string | null;
  dimensions: { width: number; height: number } | null;
} {
  const entry = CAMPUS_IMAGE_MANIFEST[buildingId];
  if (!entry) {
    return {
      src: GLOBAL_FALLBACK_IMAGE,
      fallbackSrc: GLOBAL_FALLBACK_IMAGE,
      isOfficial: false,
      isLocalPhoto: false,
      status: 'simulated-fallback',
      sourcePage: 'https://vignaniit.edu.in/',
      attribution: 'Simulated architectural preview',
      primaryAssetId: null,
      filename: null,
      dimensions: null,
    };
  }
  const active = getAssetEntry(entry.primaryAssetId);
  if (active) {
    return {
      src: active.localPath,
      fallbackSrc: entry.fallbackPath,
      isOfficial: true,
      isLocalPhoto: true,
      status: 'verified-official',
      sourcePage: active.sourcePage,
      attribution: active.attribution,
      primaryAssetId: entry.primaryAssetId,
      filename: active.localPath.split('/').pop() ?? null,
      dimensions: { width: active.width, height: active.height },
    };
  }
  const localPhoto = LOCAL_UPLOADED_PHOTOS[buildingId];
  if (localPhoto) {
    return {
      src: localPhoto.localPath,
      fallbackSrc: entry.fallbackPath,
      isOfficial: false,
      isLocalPhoto: true,
      status: 'awaiting-permission',
      sourcePage: localPhoto.sourcePage,
      attribution: `${OFFICIAL_COPYRIGHT_NOTICE} — Local uploaded copy (${localPhoto.filename}, ${localPhoto.width}×${localPhoto.height}); reuse permission not confirmed.`,
      primaryAssetId: localPhoto.assetId,
      filename: localPhoto.filename,
      dimensions: { width: localPhoto.width, height: localPhoto.height },
    };
  }
  return {
    src: entry.fallbackPath,
    fallbackSrc: entry.fallbackPath,
    isOfficial: false,
    isLocalPhoto: false,
    status: entry.status,
    sourcePage: entry.sourcePage,
    attribution: entry.attribution,
    primaryAssetId: entry.primaryAssetId,
    filename: null,
    dimensions: null,
  };
}

export interface GalleryItemStatus {
  assetId: string;
  label: string;
  officialFilename: string;
  sourcePage: string;
  isOfficial: boolean;
  localPath: string | null;
  attribution: string;
}

/** Resolves gallery assets linked to a location (e.g. cafeteria 1–3, academic infra 1–2) */
export function resolveLocationGallery(buildingId: string): GalleryItemStatus[] {
  const entry = CAMPUS_IMAGE_MANIFEST[buildingId];
  if (!entry) return [];
  const ids = [entry.primaryAssetId, ...entry.galleryAssetIds];
  return ids
    .map((id) => ALL_DISCOVERED_ASSETS.find((a) => a.id === id))
    .filter((a): a is DiscoveredCampusAsset => Boolean(a))
    .map((asset) => {
      const active = getAssetEntry(asset.id);
      return {
        assetId: asset.id,
        label: asset.locationName,
        officialFilename: asset.officialFilename,
        sourcePage: asset.sourcePage,
        isOfficial: Boolean(active),
        localPath: active ? active.localPath : null,
        attribution: active ? active.attribution : OFFICIAL_COPYRIGHT_NOTICE,
      };
    });
}

export function getImageIntegrationSummary() {
  const approvedCount = Object.keys(ACTIVE_ASSETS).length;
  const totalDiscovered = ALL_DISCOVERED_ASSETS.length;
  const localUploadedCount = Object.keys(LOCAL_UPLOADED_PHOTOS).length + 1; // +1 for campus-map.png
  return {
    totalDiscovered,
    approvedCount,
    localUploadedCount,
    awaitingPermissionCount: Math.max(0, totalDiscovered - approvedCount),
    lastSyncedAt: officialStatus.generatedAt,
  };
}
