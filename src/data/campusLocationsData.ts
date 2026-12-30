import { VerifiedLocationRecord } from './campusSurveySchema';

/**
 * Verified campus-level reference & multi-source cross-checked location records for:
 * Vignan's Institute of Information Technology (VIIT), Beside VSEZ, Duvvada, Visakhapatnam - 530049.
 *
 * Cross-checked sources (2026-12-29):
 * 1. Official VIIT Explore Our Campus aerial drone map (`public/images/official/campus-map.png`, https://vignaniit.edu.in/)
 * 2. Official geotagged accessibility PDF (`ScreenReaderAccess-Geotagged.pdf`):
 *    - Valid building/facility readings cluster on the VIIT Main Block (`17.709914..17.710640, 83.165458..83.166096`):
 *      * Exterior & entrance ramps: 17.710135, 83.166005 (P558+XFJ)
 *      * Admin Block Human Assistance desk: 17.710067, 83.165970 (P558+XFJ)
 *      * Block D corridor / accessibility sign: 17.710047, 83.165656
 *      * Block D veranda ramp: 17.710640, 83.165918 (P568+798)
 *      * Lifts / Washrooms: 17.710002, 83.165458 (P558+X6Q) & 17.710411, 83.165860 (P568+798)
 *      * Visvesvaraya Hall ramp: 17.709914, 83.165929 (P558+XFJ)
 *      * Computer lab desk: 17.710325, 83.166082 (P568+798)
 *      * Library reader facility door: 17.710330, 83.165941 (P568+798)
 *      * Library accessible seating table: 17.710509, 83.165867 (P568+798)
 *    - Directional SIGNBOARDS (NOT used as exact building centroids):
 *      * Main Block central signpost (p.6 top-left): 17.710411, 83.165860 (same GPS as Lift 2 — cached/nearby)
 *      * West campus directional signpost (p.6 top-right): 17.711122, 83.163844 (P567+FG7, points W/NW to Dharithri/PG/Pharmacy/Girls Hostel)
 *      * NE boundary signboards (p.6 bottom-left & right): 17.712064, 83.166961 (P568+WMC — repeated across two dates, NOT Dharithri Block itself)
 *    - DISCARDED OUTLIERS (~14 km east in Visakhapatnam city, stale cached GPS):
 *      * p.5 bottom-left (EEE dept sign): 17.738808, 83.294484
 *      * p.10 bottom (Wheelchair outside Strong Room-1): 17.738808, 83.294484
 * 3. OpenStreetMap Overpass API (`way 1355591102` boundary wall, `1355591096`, `1355591088`, `1355591098`, `1355591097`, `1355591101`)
 * 4. Esri World Imagery satellite imagery (zoom 18 & 19) aligned against official VIIT photographs.
 */
export const VIIT_CAMPUS_REFERENCE = {
  latitude: 17.7109,
  longitude: 83.1651,
  dmsLabel: '17°42\'39"N, 83°09\'54"E',
  address: 'Beside VSEZ, Vadlapudi Post, Duvvada, Gajuwaka, Visakhapatnam, AP – 530049',
  officialWebsite: 'https://vignaniit.edu.in/',
  geotaggedPdfUrl: 'https://vignaniit.edu.in/AllDocuments/Footer/ScreenReaderAccess-Geotagged.pdf',
  mapReferenceUrl: 'https://www.openstreetmap.org/#map=17/17.7109/83.1651',
} as const;

export const VIIT_VERIFIED_LOCATIONS: VerifiedLocationRecord[] = [
  {
    id: 'campus-anchor',
    name: 'VIIT Campus Center (Reference Anchor)',
    shortCode: 'VIIT',
    category: 'landmark',
    latitude: 17.7109,
    longitude: 83.1651,
    sourceUrl: 'https://www.openstreetmap.org/way/1355591102',
    sourceType: 'openstreetmap',
    confidence: 'high',
    verificationStatus: 'map-reference',
    notes:
      'Geometric center of mapped VIIT Duvvada campus landmarks (spanning 17.70912..17.71280°N, 83.16380..83.16654°E inside OSM compound wall way 1355591102).',
    entrances: [],
    accessibilityNotes:
      'See ScreenReaderAccess-Geotagged.pdf on vignaniit.edu.in for documented Divyangjan facilities.',
    imageManifestId: null,
    sceneId: 'quad-overview',
    mapBuildingId: null,
  },
  {
    id: 'main-entrance',
    name: 'Main Entrance',
    shortCode: 'ENT',
    category: 'hostel',
    latitude: 17.70912,
    longitude: 83.16618,
    sourceUrl: 'https://vignaniit.edu.in/',
    sourceType: 'openstreetmap',
    confidence: 'high',
    verificationStatus: 'map-reference',
    notes:
      'White entrance gate arch clearly visible on satellite imagery immediately north of OSM power tower (17.709036, 83.166285) at the south start of campus road way 881877735.',
    entrances: [{ id: 'ent_main', label: 'Primary Gate', latitude: 17.70912, longitude: 83.16618, accessible: true, verified: false }],
    accessibilityNotes: 'Pending field verification of curb ramps and accessible pedestrian lane.',
    imageManifestId: 'hst-s',
    sceneId: 'quad-overview',
    mapBuildingId: 'hst-s',
  },
  {
    id: 'viit-main-block',
    name: 'VIIT Main Block',
    shortCode: 'MAIN',
    category: 'administration',
    latitude: 17.71012,
    longitude: 83.16595,
    sourceUrl: 'https://vignaniit.edu.in/AllDocuments/Footer/ScreenReaderAccess-Geotagged.pdf',
    sourceType: 'official-pdf',
    confidence: 'high',
    verificationStatus: 'official-documented',
    notes:
      'Anchored by official geotagged PDF readings inside Main Block: Admin Assistance Desk (17.710067, 83.165970), Exterior/Entrance Ramp (17.710135, 83.166005), Lifts (17.710002, 83.165458 & 17.710411, 83.165860), and Block D veranda (17.710640, 83.165918). Cross-checked with satellite imagery.',
    entrances: [{ id: 'ent_main_block_ramp', label: 'Main Block Ramp', latitude: 17.710135, longitude: 83.166005, accessible: true, verified: true }],
    accessibilityNotes: 'Documented Divyangjan ramps, handrails, lifts, accessible washrooms, and help desk inside Main Block (ScreenReaderAccess-Geotagged.pdf).',
    imageManifestId: 'adm',
    sceneId: 'quad-overview',
    mapBuildingId: 'adm',
  },
  {
    id: 'dharithri-block',
    name: 'Dharithri Block',
    shortCode: 'DHB',
    category: 'classroom',
    latitude: 17.7109,
    longitude: 83.16392,
    sourceUrl: 'https://www.openstreetmap.org/way/1355591096',
    sourceType: 'openstreetmap',
    confidence: 'high',
    verificationStatus: 'map-reference',
    notes:
      'Centroid of OSM building way 1355591096 west of the main oval running track. Matches dharithri-block.jpeg (white 4-story facade with rooftop solar racks facing the ground) and official Explore Our Campus drone map bearing. Note: PDF p.6 Dharithri signboard GPS (17.712064, 83.166961) was NOT used as building coord because it is a repeated NE signboard reading.',
    entrances: [],
    accessibilityNotes: 'Pending field verification of lifts, ramps, and accessible restrooms.',
    imageManifestId: 'eng',
    sceneId: 'engineering-plaza',
    mapBuildingId: 'eng',
  },
  {
    id: 'central-library',
    name: 'Central Library',
    shortCode: 'LIB',
    category: 'library',
    latitude: 17.71042,
    longitude: 83.1659,
    sourceUrl: 'https://vignaniit.edu.in/AllDocuments/Footer/ScreenReaderAccess-Geotagged.pdf',
    sourceType: 'official-pdf',
    confidence: 'high',
    verificationStatus: 'official-documented',
    notes:
      'Midpoint of official geotagged PDF Library photos inside VIIT Main Block central wing: Reader Facility door (17.710330, 83.165941) and Accessible Reading Table (17.710509, 83.165867). Official stats verified from vignaniit.edu.in/library.',
    entrances: [],
    accessibilityNotes: 'Reader facility and accessible seating documented in ScreenReaderAccess-Geotagged.pdf p.8.',
    imageManifestId: 'lib',
    sceneId: 'library-atrium',
    mapBuildingId: 'lib',
  },
  {
    id: 'ladies-hostel',
    name: 'Ladies Hostel',
    shortCode: 'LSH',
    category: 'hostel',
    latitude: 17.7128,
    longitude: 83.16427,
    sourceUrl: 'https://www.openstreetmap.org/way/1355591088',
    sourceType: 'openstreetmap',
    confidence: 'high',
    verificationStatus: 'map-reference',
    notes:
      'Centroid of OSM building way 1355591088 in the north-west corner of campus. U-shaped 5-story white building matches ladies-hostel.jpeg and official Explore Our Campus drone map (in front of the hill behind Main Block).',
    entrances: [],
    accessibilityNotes: 'Pending field verification.',
    imageManifestId: 'hst-n',
    sceneId: null,
    mapBuildingId: 'hst-n',
  },
  {
    id: 'viit-ground',
    name: 'VIIT Ground',
    shortCode: 'GRD',
    category: 'sports',
    latitude: 17.71044,
    longitude: 83.16464,
    sourceUrl: 'https://www.openstreetmap.org/way/1355591098',
    sourceType: 'openstreetmap',
    confidence: 'high',
    verificationStatus: 'map-reference',
    notes:
      'Exact centroid of OSM running track way 1355591098 (17.709718..17.711226°N, 83.164216..83.165096°E), the primary oval cricket/football/athletics ground between Dharithri Block and VIIT Main Block.',
    entrances: [],
    accessibilityNotes: 'Pending field verification.',
    imageManifestId: 'aud',
    sceneId: 'auditorium-plaza',
    mapBuildingId: 'aud',
  },
  {
    id: 'mech-civil-labs',
    name: 'Mechanical and Civil Laboratories',
    shortCode: 'MCL',
    category: 'lab',
    latitude: 17.70962,
    longitude: 83.1638,
    sourceUrl: 'https://vignaniit.edu.in/academic-infrastructure',
    sourceType: 'placeholder-relative',
    confidence: 'low',
    verificationStatus: 'approximate',
    notes:
      'APPROXIMATE POSITION: Matches long single-story corrugated-roof workshop shed west-southwest of VIIT Ground on satellite imagery and official Explore Our Campus relative placement (far left of main ground). Individual workshop entrances are unverified in PDF/OSM and should be confirmed with phone GPS.',
    entrances: [],
    accessibilityNotes: 'Pending field verification.',
    imageManifestId: 'csl',
    sceneId: 'cs-lab-interior',
    mapBuildingId: 'csl',
  },
  {
    id: 'cafeteria',
    name: 'Cafeteria (Annapoorna)',
    shortCode: 'CAF',
    category: 'canteen',
    latitude: 17.71128,
    longitude: 83.16532,
    sourceUrl: 'https://vignaniit.edu.in/cafeteria',
    sourceType: 'placeholder-relative',
    confidence: 'medium',
    verificationStatus: 'approximate',
    notes:
      'APPROXIMATE POSITION: Visual satellite match to terracotta/red-tiled hip-roof building at the north-east edge of VIIT Ground (matching canteen.jpeg red tiled roof). Confirm exact door coordinates with phone GPS.',
    entrances: [],
    accessibilityNotes: 'Pending field verification.',
    imageManifestId: 'can',
    sceneId: 'commons-canteen',
    mapBuildingId: 'can',
  },
  {
    id: 'solar-park',
    name: 'Solar Park',
    shortCode: 'SLR',
    category: 'lab',
    latitude: 17.71052,
    longitude: 83.16612,
    sourceUrl: 'https://vignaniit.edu.in/campus-life',
    sourceType: 'official-website',
    confidence: 'high',
    verificationStatus: 'map-reference',
    notes:
      'Rooftop solar array visible on the east/north-east wing of VIIT Main Block in zoom-19 satellite imagery, confirmed directly by main-block.jpeg ("VIGNAN SOLAR POWER PARK" sign on roof) and campus-map.png.',
    entrances: [],
    accessibilityNotes: 'Rooftop installation — not a general student walkway destination.',
    imageManifestId: 'phy',
    sceneId: null,
    mapBuildingId: 'phy',
  },
  {
    id: 'administrative-office',
    name: 'Administrative Office',
    shortCode: 'ADM',
    category: 'administration',
    latitude: 17.710067,
    longitude: 83.16597,
    sourceUrl: 'https://vignaniit.edu.in/AllDocuments/Footer/ScreenReaderAccess-Geotagged.pdf',
    sourceType: 'official-pdf',
    confidence: 'high',
    verificationStatus: 'official-documented',
    notes:
      'Exact GPS reading from ScreenReaderAccess-Geotagged.pdf p.2 ("Human Assistance providing at the Administrative Block": Lat 17.710067, Long 83.16597, P558+XFJ). Grouped with VIIT Main Block on the map.',
    entrances: [],
    accessibilityNotes: 'Human assistance enquiry counter documented at Administrative Block (PDF p.2).',
    imageManifestId: 'adm',
    sceneId: 'quad-overview',
    mapBuildingId: 'adm',
  },
  {
    id: 'seminar-halls',
    name: 'Seminar Halls',
    shortCode: 'SEM',
    category: 'classroom',
    latitude: 17.70993,
    longitude: 83.16592,
    sourceUrl: 'https://vignaniit.edu.in/AllDocuments/Footer/ScreenReaderAccess-Geotagged.pdf',
    sourceType: 'official-pdf',
    confidence: 'medium',
    verificationStatus: 'official-documented',
    notes:
      'Placed near the PDF-verified Visvesvaraya Hall ramp inside Main Block south wing (Lat 17.709914, Long 83.165929, P558+XFJ). Note: additional smaller seminar halls exist across other VIIT blocks.',
    entrances: [],
    accessibilityNotes: 'Accessible ramp near Visvesvaraya Hall documented in ScreenReaderAccess-Geotagged.pdf p.5.',
    imageManifestId: 'hum',
    sceneId: 'auditorium-plaza',
    mapBuildingId: 'hum',
  },
  {
    id: 'ground-2',
    name: 'Ground 2',
    shortCode: 'GRD-2',
    category: 'sports',
    latitude: 17.71016,
    longitude: 83.16634,
    sourceUrl: 'https://vignaniit.edu.in/campus-life',
    sourceType: 'official-website',
    confidence: 'medium',
    verificationStatus: 'map-reference',
    notes:
      'Satellite match to rectangular grassy/dirt ground immediately east of Main Block solar wing, aligned with ground-2.png (blue-white facade on right, palm trees & yellow buses along curved lot).',
    entrances: [],
    accessibilityNotes: 'Pending field verification.',
    imageManifestId: 'ground-2',
    sceneId: null,
    mapBuildingId: 'ground-2',
  },
  {
    id: 'ground-3',
    name: 'Ground 3',
    shortCode: 'GRD-3',
    category: 'sports',
    latitude: 17.7109,
    longitude: 83.16654,
    sourceUrl: 'https://vignaniit.edu.in/campus-life',
    sourceType: 'official-website',
    confidence: 'medium',
    verificationStatus: 'map-reference',
    notes:
      'Satellite match to rectangular outdoor ground north of the yellow-bus parking road, aligned with ground-3.png (looking north toward the large building under construction).',
    entrances: [],
    accessibilityNotes: 'Pending field verification.',
    imageManifestId: 'ground-3',
    sceneId: null,
    mapBuildingId: 'ground-3',
  },
  {
    id: 'ground-4',
    name: 'Ground 4',
    shortCode: 'GRD-4',
    category: 'sports',
    latitude: 17.70964,
    longitude: 83.16632,
    sourceUrl: 'https://www.openstreetmap.org/way/1355591101',
    sourceType: 'openstreetmap',
    confidence: 'high',
    verificationStatus: 'map-reference',
    notes:
      'Exact match to OSM basketball court (way 1355591101), adjacent volleyball courts, and green assembly lawn (way 1355591097) directly south of Main Block — verified pixel-for-pixel with ground-4.png & ground.jpeg.',
    entrances: [],
    accessibilityNotes: 'Pending field verification.',
    imageManifestId: 'ground-4',
    sceneId: null,
    mapBuildingId: 'ground-4',
  },
  {
    id: 'temple',
    name: 'Temple',
    shortCode: 'TMP',
    category: 'landmark',
    latitude: 17.70896,
    longitude: 83.16531,
    sourceUrl: 'https://vignaniit.edu.in/transport.php',
    sourceType: 'placeholder-relative',
    confidence: 'low',
    verificationStatus: 'approximate',
    notes:
      'Google Maps listing: Sri Sri Varasidhi Bhudhividata Vinayaka Temple (Plus Code: P558+H5F, VIIT campus, Duvvada). Listed on vignaniit.edu.in/transport.php. Small structure along the south-west compound wall; no verified pedestrian path geometry exists in campusPaths.geojson yet (n_hum is ~126m NE straight-line across lawns/parking). Collect entrance GPS and footpath waypoints on site.',
    entrances: [],
    accessibilityNotes:
      'Official photo (vinayaka-temple.PNG) clearly shows 4 stone steps leading into the shrine gate — NOT step-free / NOT confirmed wheelchair accessible.',
    imageManifestId: 'temple',
    sceneId: null,
    mapBuildingId: 'temple',
  },
  {
    id: 'parking-area',
    name: 'Parking Area',
    shortCode: 'PRK',
    category: 'transport',
    latitude: 17.70928,
    longitude: 83.16578,
    sourceUrl: 'https://vignaniit.edu.in/campus-life',
    sourceType: 'official-website',
    confidence: 'medium',
    verificationStatus: 'map-reference',
    notes:
      'Open dirt two-wheeler parking lot immediately west of Main Entrance inside the south compound wall, visibly holding parked vehicles on zoom-19 satellite imagery and matching PRK on campus-map.png.',
    entrances: [],
    accessibilityNotes: 'Verify accessible parking bays during phone GPS survey.',
    imageManifestId: 'parking-area',
    sceneId: null,
    mapBuildingId: 'parking-area',
  },
  {
    id: 'g-foyer',
    name: 'G Foyer',
    shortCode: 'GFY',
    category: 'sports',
    // Shared reference anchor with Seminar Halls (no isolated G Foyer GPS reading exists yet)
    latitude: 17.70993,
    longitude: 83.16592,
    sourceUrl: 'https://vignaniit.edu.in/',
    sourceType: 'placeholder-relative',
    confidence: 'low',
    verificationStatus: 'pending-field-verification',
    notes:
      'Separate destination located beside Seminar Halls (confirmed by project context — NOT a Main Block floor-plan room or fifth-floor space). Uses Seminar Halls reference anchor (17.70993, 83.16592) until G Foyer entrance GPS and walking path are surveyed on site.',
    entrances: [],
    accessibilityNotes: 'Pending field verification of entrance ramp and connecting footpath.',
    imageManifestId: 'hum',
    sceneId: null,
    mapBuildingId: 'g-foyer',
  },
];

export const VERIFIED_LOCATION_BY_MAP_ID: Record<string, VerifiedLocationRecord> = Object.fromEntries(
  VIIT_VERIFIED_LOCATIONS.filter((r) => r.mapBuildingId && r.id !== 'administrative-office').map((r) => [
    r.mapBuildingId!,
    r,
  ])
);
