import {
  CampusBuilding,
  CategoryMeta,
  LocationCategory,
  RouteEdge,
  RouteNode,
} from '../types/campus';
import { resolveLocationImage } from './imageManifest';

/**
 * VERIFIED REAL-WORLD CAMPUS GEOMETRY (cross-checked 2026-12-29):
 * Vignan's Institute of Information Technology (VIIT), Beside VSEZ, Duvvada, Visakhapatnam – 530049.
 *
 * Sources:
 * 1. Official VIIT Explore Our Campus aerial drone map (`public/images/official/campus-map.png`)
 * 2. Official geotagged accessibility PDF (`ScreenReaderAccess-Geotagged.pdf`) — distinguishing
 *    actual building/facility coordinates from directional signboards and discarding two stale
 *    `17.738808, 83.294484` outlier readings (~14 km east).
 * 3. OpenStreetMap Overpass API (`way 1355591102` boundary wall, `1355591096`, `1355591088`,
 *    `1355591098`, `1355591097`, `1355591101`, and campus service roads).
 * 4. Esri World Imagery satellite tiles (zoom 18 & 19) aligned against official VIIT photos.
 *
 * NOTE: `can` (Annapoorna Cafeteria) and `csl` (Mechanical & Civil Labs) are marked approximate
 * in `campusLocationsData.ts` pending on-site phone GPS confirmation.
 */
const VERIFIED_CENTER: [number, number] = [17.7109, 83.1651];

export const CAMPUS_META = {
  name: "Vignan's Institute of Information Technology",
  shortName: 'VIIT Visakhapatnam',
  location: 'Duvvada, Visakhapatnam',
  subtitle: 'Smart Campus Navigator',
  officialUrl: 'https://vignaniit.edu.in',
  demoCoordsLabel: 'VIIT Duvvada · 17.7109°N, 83.1651°E · OSM & PDF aligned',
  centerSource: 'OSM campus boundary (way 1355591102), satellite imagery & ScreenReaderAccess-Geotagged.pdf',
  centerStatus: 'map-reference' as const,
  center: VERIFIED_CENTER,
  areaAcres: 0,
  walkSpeedMps: 1.35, // ~4.8 km/h typical walking pace
};

export const CATEGORY_LIST: LocationCategory[] = [
  'library',
  'classroom',
  'lab',
  'canteen',
  'hostel',
  'auditorium',
  'administration',
];

export const CATEGORIES: Record<LocationCategory, CategoryMeta> = {
  library: {
    id: 'library',
    label: 'Central Library',
    shortLabel: 'Library',
    color: '#1d4ed8',
    softBg: 'bg-blue-50',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-200',
  },
  classroom: {
    id: 'classroom',
    label: 'Academic Blocks & Halls',
    shortLabel: 'Academic',
    color: '#2563eb',
    softBg: 'bg-blue-50',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-200',
  },
  lab: {
    id: 'lab',
    label: 'Labs & Green Campus',
    shortLabel: 'Labs & Solar',
    color: '#0891b2',
    softBg: 'bg-cyan-50',
    textColor: 'text-cyan-700',
    borderColor: 'border-cyan-200',
  },
  canteen: {
    id: 'canteen',
    label: 'Cafeteria Zone',
    shortLabel: 'Cafeteria',
    color: '#ea580c',
    softBg: 'bg-orange-50',
    textColor: 'text-orange-700',
    borderColor: 'border-orange-200',
  },
  hostel: {
    id: 'hostel',
    label: 'Hostel & Entrance',
    shortLabel: 'Hostel / Gate',
    color: '#4338ca',
    softBg: 'bg-indigo-50',
    textColor: 'text-indigo-700',
    borderColor: 'border-indigo-200',
  },
  auditorium: {
    id: 'auditorium',
    label: 'Sports & Grounds',
    shortLabel: 'Grounds',
    color: '#0284c7',
    softBg: 'bg-sky-50',
    textColor: 'text-sky-700',
    borderColor: 'border-sky-200',
  },
  administration: {
    id: 'administration',
    label: 'Main Block & Admin',
    shortLabel: 'Main / Admin',
    color: '#0f2140',
    softBg: 'bg-slate-100',
    textColor: 'text-slate-800',
    borderColor: 'border-slate-300',
  },
};

/**
 * 10 Mapped Known VIIT Campus Landmarks using real-world coordinates cross-checked against:
 * - Official VIIT Explore Our Campus aerial map (`campus-map.png`)
 * - Official geotagged accessibility PDF (`ScreenReaderAccess-Geotagged.pdf`)
 * - OpenStreetMap Overpass building/track polygons & Esri World Imagery (zoom 18 & 19).
 *
 * Approximate locations (`can`, `csl`) are clearly marked pending field GPS verification.
 */
export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  {
    id: 'lib',
    name: 'Central Library',
    shortCode: 'LIB',
    category: 'library',
    description:
      'VIIT\'s automated central knowledge hub spanning 2,220 sq. m. with seating for over 310 students, digital library systems, student book bank, audio-visual rooms, and reprographic services.',
    latitude: 17.71042,
    longitude: 83.1659,
    entryNodeId: 'n_lib',
    openingHours: 'Check official VIIT website for current hours',
    floors: 0,
    capacity: '310+ seats',
    status: 'Open',
    facilities: ['EZLIB Automation', '60 Digital Systems', '100 Mbps Internet', 'Book Bank', 'Reprographics', 'Audio-Visual Rooms'],
    rooms: [
      '60,357 total volumes & 11,548 titles',
      '6,226 e-books (+380 McGraw-Hill e-books)',
      '6,762+ e-journals (IEEE, Elsevier, J-Gate, ASCE, ASME)',
      '2,438 project reports & 125 print periodicals',
    ],
    imageUrl: resolveLocationImage('lib').src,
    footprint: [
      [17.71054, 83.16578],
      [17.71054, 83.16602],
      [17.7103, 83.16602],
      [17.7103, 83.16578],
    ],
  },
  {
    id: 'eng',
    name: 'Dharithri Block',
    shortCode: 'DHB',
    category: 'classroom',
    description:
      'Prominent academic block at Vignan\'s Institute of Information Technology housing engineering departments, ICT-enabled classrooms, and collaborative learning spaces.',
    latitude: 17.7109,
    longitude: 83.16392,
    entryNodeId: 'n_eng',
    openingHours: 'Check official VIIT website for schedule',
    floors: 0,
    capacity: 'Verified on campus',
    status: 'Open',
    facilities: ['ICT Classrooms', 'Digital Projectors', 'Academic Departments', 'LMS Access', 'Campus Network'],
    rooms: [
      'Primary academic landmark on VIIT campus (west of VIIT Ground)',
      'Exact room numbers & department floors are not verified in this local dataset',
    ],
    imageUrl: resolveLocationImage('eng').src,
    footprint: [
      [17.711211, 83.164044],
      [17.710967, 83.164003],
      [17.710955, 83.16408],
      [17.710819, 83.164057],
      [17.710831, 83.163981],
      [17.71059, 83.16394],
      [17.710618, 83.163762],
      [17.71086, 83.163802],
      [17.710869, 83.163742],
      [17.711005, 83.163764],
      [17.710996, 83.163825],
      [17.711239, 83.163866],
    ],
  },
  {
    id: 'hum',
    name: 'Seminar Halls',
    shortCode: 'SEM',
    category: 'classroom',
    description:
      'Well-equipped seminar and conference halls on the VIIT campus used for guest lectures, technical symposia, pre-placement training, and faculty development programs.',
    latitude: 17.70993,
    longitude: 83.16592,
    entryNodeId: 'n_hum',
    openingHours: 'Event schedules via official VIIT website',
    floors: 0,
    capacity: 'Verified on campus',
    status: 'Open',
    facilities: ['Audio-Visual Aids', 'Projectors', 'Guest Lecture Venue', 'Symposia & Workshops', 'Placement Training'],
    rooms: [
      'Anchored near Visvesvaraya Hall ramp in VIIT Main Block south wing',
      'Specific hall numbers & seating capacities are not verified here',
    ],
    imageUrl: resolveLocationImage('hum').src,
    footprint: [
      [17.71002, 83.16582],
      [17.71002, 83.16604],
      [17.70986, 83.16604],
      [17.70986, 83.16582],
    ],
  },
  {
    id: 'csl',
    name: 'Mechanical and Civil Laboratories',
    shortCode: 'MCL',
    category: 'lab',
    description:
      'Dedicated laboratory and workshop zones supporting hands-on practical training, specialized machinery experiments, and research for Mechanical and Civil Engineering.',
    latitude: 17.70962,
    longitude: 83.1638,
    entryNodeId: 'n_csl',
    openingHours: 'As per department lab timetable',
    floors: 0,
    capacity: 'Lab zones',
    status: 'Open',
    facilities: ['Engineering Machinery', 'Workshop Setups', 'Practical Training', 'Research Apparatus'],
    rooms: [
      'Mechanical & Civil practical laboratory zone (approximate position west-southwest of VIIT Ground)',
      'Individual lab room numbers are not verified in this local dataset',
    ],
    imageUrl: resolveLocationImage('csl').src,
    footprint: [
      [17.7098, 83.16372],
      [17.7098, 83.16388],
      [17.70942, 83.16388],
      [17.70942, 83.16372],
    ],
  },
  {
    id: 'phy',
    name: 'Solar Park',
    shortCode: 'SLR',
    category: 'lab',
    description:
      'Vignan\'s Solar Park represents VIIT\'s green campus and renewable-energy sustainability initiative located atop the Main Block east wing.',
    latitude: 17.71052,
    longitude: 83.16612,
    entryNodeId: 'n_phy',
    openingHours: 'Campus landmark',
    floors: 0,
    capacity: 'Green Zone',
    status: 'Open',
    facilities: ['Sustainable Energy', 'Green Campus Landmark', 'Solar Power Infrastructure'],
    rooms: [
      'Vignan\'s Solar Park rooftop array on VIIT Main Block east wing',
      'Restricted rooftop installation — view from campus signage / courtyard',
    ],
    imageUrl: resolveLocationImage('phy').src,
    footprint: [
      [17.71066, 83.16598],
      [17.71072, 83.16616],
      [17.71042, 83.16634],
      [17.71034, 83.16612],
    ],
  },
  {
    id: 'can',
    name: 'Cafeteria Zone (Annapoorna)',
    shortCode: 'CAF',
    category: 'canteen',
    description:
      'Known officially as Annapoorna Cafeteria, this campus hub serves balanced meals, snacks, and beverages with a focus on hygiene, nutrition, and student-friendly dining.',
    latitude: 17.71128,
    longitude: 83.16532,
    entryNodeId: 'n_can',
    openingHours: 'Check official VIIT website for timings',
    floors: 0,
    capacity: 'Dining hub',
    status: 'Open',
    facilities: ['Meals & Snacks', 'Beverages', 'Clean Seating Areas', 'Hygienic Food Standards'],
    rooms: [
      'Official dining facility: Annapoorna Cafeteria (approximate position NE of VIIT Ground)',
      'Exact menu pricing & counter hours are not verified locally',
    ],
    imageUrl: resolveLocationImage('can').src,
    footprint: [
      [17.71137, 83.1652],
      [17.71137, 83.16545],
      [17.71118, 83.16545],
      [17.71118, 83.1652],
    ],
  },
  {
    id: 'hst-n',
    name: 'Ladies Hostel',
    shortCode: 'LSH',
    category: 'hostel',
    description:
      'VIIT provides secure residential hostel facilities for girls and boys. Official hostel listings include Sarojini Naidu Girls Hostel along with additional campus and off-campus accommodations.',
    latitude: 17.7128,
    longitude: 83.16427,
    entryNodeId: 'n_hst_n',
    openingHours: 'Residential facility · 24/7 security',
    floors: 0,
    capacity: 'See hostel list',
    status: '24/7',
    facilities: ['High-Speed Wi-Fi', 'TV/DTH Lounges', 'Hygienic Mess', 'Security', 'Separate Girls & Boys Hostels'],
    rooms: [
      'Girls: Sarojini Naidu (~726), FakirTakiya (~100), Kurmannapalem-1 & 2, Simon Nagar-1 & 2',
      'Boys: Sathivani Palem (~220), Vignan International Hostels 1, 2 & 3',
    ],
    imageUrl: resolveLocationImage('hst-n').src,
    footprint: [
      [17.712872, 83.16395],
      [17.71291, 83.164063],
      [17.712873, 83.164077],
      [17.712884, 83.164109],
      [17.712921, 83.164095],
      [17.713004, 83.164336],
      [17.712966, 83.16435],
      [17.712978, 83.164385],
      [17.713016, 83.16437],
      [17.713054, 83.16448],
      [17.712742, 83.164598],
      [17.712702, 83.164483],
      [17.712948, 83.16439],
      [17.712938, 83.164362],
      [17.712895, 83.164378],
      [17.712864, 83.164286],
      [17.712817, 83.164304],
      [17.712796, 83.164242],
      [17.712843, 83.164224],
      [17.712812, 83.164136],
      [17.712855, 83.16412],
      [17.712844, 83.164089],
      [17.712599, 83.164181],
      [17.71256, 83.164068],
    ],
  },
  {
    id: 'hst-s',
    name: 'Main Entrance',
    shortCode: 'ENT',
    category: 'hostel',
    description:
      'Primary campus entrance to Vignan\'s Institute of Information Technology (VIIT), Visakhapatnam. Use this point as the main starting point for campus routes.',
    latitude: 17.70912,
    longitude: 83.16618,
    entryNodeId: 'n_hst_s',
    openingHours: 'Primary campus entry point',
    floors: 0,
    capacity: 'Campus Gate',
    status: '24/7',
    facilities: ['Main Entry Access', 'Campus Signage', 'Near Parking Area'],
    rooms: [
      'Starting landmark for visitors and students',
      'Parking Area sits immediately west of the Main Entrance gate',
    ],
    imageUrl: resolveLocationImage('hst-s').src,
    footprint: [
      [17.7092, 83.1661],
      [17.70916, 83.16628],
      [17.70904, 83.16624],
      [17.70908, 83.16606],
    ],
  },
  {
    id: 'aud',
    name: 'VIIT Ground',
    shortCode: 'GRD',
    category: 'auditorium',
    description:
      'Outdoor sports and open-air campus ground supporting physical education, outdoor games, athletic events, and student activities. Additional campus grounds include Ground 2, Ground 3, and Ground 4.',
    latitude: 17.71044,
    longitude: 83.16464,
    entryNodeId: 'n_aud',
    openingHours: 'Campus sports & events schedule',
    floors: 0,
    capacity: 'Outdoor Ground',
    status: 'Open',
    facilities: ['Outdoor Sports', 'Athletic Events', 'Student Gatherings', 'Open-Air Venue'],
    rooms: [
      'Main oval track & cricket/football ground (OSM way 1355591098)',
      'Additional grounds: Ground 2 (east), Ground 3 (NE) & Ground 4 (south of Main Block)',
    ],
    imageUrl: resolveLocationImage('aud').src,
    footprint: [
      [17.710869, 83.164216],
      [17.71003, 83.164264],
      [17.709927, 83.164298],
      [17.709837, 83.164378],
      [17.709758, 83.164502],
      [17.709718, 83.164663],
      [17.709755, 83.164813],
      [17.70982, 83.164937],
      [17.709887, 83.165017],
      [17.709982, 83.165068],
      [17.710096, 83.165096],
      [17.710942, 83.165034],
      [17.711038, 83.164995],
      [17.711153, 83.164891],
      [17.711214, 83.164746],
      [17.711226, 83.164599],
      [17.711181, 83.164461],
      [17.711094, 83.164309],
      [17.71099, 83.164223],
    ],
  },
  {
    id: 'adm',
    name: 'VIIT Main Block & Admin Office',
    shortCode: 'MAIN',
    category: 'administration',
    description:
      'Central campus landmark combining VIIT Main Block and the Administrative Office for institutional leadership, academic coordination, and student services.',
    latitude: 17.71012,
    longitude: 83.16595,
    entryNodeId: 'n_adm',
    openingHours: 'Check official VIIT website for office hours',
    floors: 0,
    capacity: 'Admin Landmark',
    status: 'Open',
    facilities: ['Administrative Office', 'Institutional Operations', 'Student Services', 'Central Landmark'],
    rooms: [
      'Combines VIIT Main Block & Administrative Office landmark',
      'Anchored by official geotagged accessibility PDF (17.710067, 83.165970)',
    ],
    imageUrl: resolveLocationImage('adm').src,
    footprint: [
      [17.71066, 83.1654],
      [17.71082, 83.16562],
      [17.71072, 83.16582],
      [17.71084, 83.16602],
      [17.71042, 83.16632],
      [17.71022, 83.1661],
      [17.71005, 83.16622],
      [17.7099, 83.16628],
      [17.70984, 83.16616],
      [17.71004, 83.16592],
      [17.70982, 83.16562],
      [17.70998, 83.16544],
      [17.71022, 83.16566],
    ],
  },
  {
    id: 'ground-2',
    name: 'Ground 2',
    shortCode: 'G2',
    category: 'auditorium',
    description:
      'Outdoor campus ground used for kho-kho, kabaddi, and traditional small games, located immediately east of the Main Block solar wing beside the East Campus Service Road.',
    latitude: 17.71016,
    longitude: 83.16634,
    entryNodeId: 'n_ground_2',
    openingHours: 'Campus sports & events schedule',
    floors: 0,
    capacity: 'Outdoor Ground',
    status: 'Open',
    facilities: ['Kho-Kho', 'Kabaddi', 'Small Games', 'Open-Air Venue'],
    rooms: [
      'Positioned east of VIIT Main Block solar wing (cross-checked with ground-2.png & satellite)',
      'Accessed directly via East Campus Service Road',
    ],
    imageUrl: resolveLocationImage('ground-2').src,
    footprint: [
      [17.71028, 83.1662],
      [17.71028, 83.16652],
      [17.70998, 83.16652],
      [17.70998, 83.1662],
    ],
  },
  {
    id: 'ground-3',
    name: 'Ground 3',
    shortCode: 'G3',
    category: 'auditorium',
    description:
      'Outdoor sports ground specially designated for kabaddi and volleyball practice and competitions, positioned north of the bus bay along the east campus service road.',
    latitude: 17.7109,
    longitude: 83.16654,
    entryNodeId: 'n_ground_3',
    openingHours: 'Campus sports & events schedule',
    floors: 0,
    capacity: 'Outdoor Ground',
    status: 'Open',
    facilities: ['Kabaddi', 'Volleyball', 'Outdoor Practice', 'Competitions'],
    rooms: [
      'Positioned north of the east bus bay (cross-checked with ground-3.png & satellite)',
      'Accessed directly via East / North-East Campus Road',
    ],
    imageUrl: resolveLocationImage('ground-3').src,
    footprint: [
      [17.71122, 83.16638],
      [17.71122, 83.1667],
      [17.71066, 83.1667],
      [17.71066, 83.16638],
    ],
  },
  {
    id: 'ground-4',
    name: 'Ground 4',
    shortCode: 'G4',
    category: 'auditorium',
    description:
      'Spacious outdoor sports and assembly zone featuring the basketball court, volleyball courts, and green assembly lawn directly south of VIIT Main Block.',
    latitude: 17.70964,
    longitude: 83.16632,
    entryNodeId: 'n_ground_4',
    openingHours: 'Campus sports & assembly schedule',
    floors: 0,
    capacity: 'Courts & Lawn',
    status: 'Open',
    facilities: ['Basketball Court', 'Volleyball Courts', 'Assembly Lawn', 'Outdoor Sports'],
    rooms: [
      'Matches OSM basketball court way 1355591101 & adjacent lawn way 1355591097',
      'Directly accessible from Main Gate Courtyard & Assembly Lawn Walkway',
    ],
    imageUrl: resolveLocationImage('ground-4').src,
    footprint: [
      [17.709799, 83.166267],
      [17.709606, 83.166497],
      [17.709473, 83.166374],
      [17.709665, 83.166144],
    ],
  },
  {
    id: 'parking-area',
    name: 'Parking Area',
    shortCode: 'PRK',
    category: 'hostel',
    description:
      'Designated shaded student two-wheeler and vehicle parking area located immediately west of the Main Entrance gate inside the south compound wall.',
    latitude: 17.70928,
    longitude: 83.16578,
    entryNodeId: 'j_park_w',
    openingHours: 'Campus operating hours',
    floors: 0,
    capacity: 'Vehicle Parking',
    status: 'Open',
    facilities: ['Two-Wheeler Parking', 'Shaded Area', 'Near Main Entrance'],
    rooms: [
      'Located west of Main Entrance inside south compound wall',
      'Accessible via Parking Area Access Path from Main Gate Courtyard',
    ],
    imageUrl: resolveLocationImage('parking-area').src,
    footprint: [
      [17.70945, 83.16562],
      [17.70945, 83.16596],
      [17.70914, 83.16596],
      [17.70914, 83.16562],
    ],
  },
  {
    id: 'temple',
    name: 'Temple (Vinayaka Temple)',
    shortCode: 'TMP',
    category: 'administration',
    description:
      'Sri Sri Varasidhi Bhudhividata Vinayaka Temple (Google Plus Code: P558+H5F) inside the VIIT campus along the south-west compound wall. Approximate position pending on-site GPS footpath verification. Official photo shows 4 stone steps at the shrine entrance (not confirmed step-free).',
    latitude: 17.70896,
    longitude: 83.16531,
    entryNodeId: '',
    openingHours: 'Campus landmark',
    floors: 0,
    capacity: 'Spiritual Landmark',
    status: 'Open',
    facilities: ['Vinayaka Shrine', 'Quiet Reflection Area'],
    rooms: [
      'Google Maps listing: Sri Sri Varasidhi Bhudhividata Vinayaka Temple · Plus Code: P558+H5F',
      'Accessibility note: 4 stone steps visible at shrine entrance in official photo (not step-free)',
      'Verified in-app pedestrian walkway connection pending on-site GPS survey',
    ],
    imageUrl: resolveLocationImage('temple').src,
    footprint: [
      [17.70901, 83.16526],
      [17.70901, 83.16536],
      [17.70891, 83.16536],
      [17.70891, 83.16526],
    ],
  },
  {
    id: 'g-foyer',
    name: 'G Foyer',
    shortCode: 'GFY',
    category: 'auditorium',
    description:
      'Separate campus gathering and foyer venue located beside Seminar Halls at VIIT. Not a room on the Main Block indoor floor plans (F1–F4).',
    // Uses Seminar Halls' verified reference anchor — no isolated G Foyer GPS reading available yet
    latitude: 17.70993,
    longitude: 83.16592,
    entryNodeId: '',
    openingHours: 'Event schedules via official VIIT website',
    floors: 0,
    capacity: 'Event Foyer',
    status: 'Open',
    facilities: ['Gathering Space', 'Adjacent to Seminar Halls', 'Campus Event Venue'],
    rooms: [
      'Separate destination beside Seminar Halls (not part of F1–F4 floor plans)',
      'Exact entrance GPS & walking path connection pending on-site verification',
    ],
    imageUrl: resolveLocationImage('hum').src,
    footprint: [
      [17.70996, 83.16594],
      [17.70996, 83.16603],
      [17.70987, 83.16603],
      [17.70987, 83.16594],
    ],
  },
];

/** Additional verified VIIT campus landmarks listed transparently alongside their cross-checked references */
export const ADDITIONAL_VIIT_LANDMARKS = [
  {
    name: 'Ground 2, Ground 3 & Ground 4',
    category: 'Sports & Outdoor Areas',
    description:
      'Open-air sports and activity grounds cross-checked on satellite imagery & OSM: Ground 2 (17.71016, 83.16634), Ground 3 (17.71090, 83.16654), and Ground 4 basketball/volleyball/lawn (17.70964, 83.16632).',
    sourceUrl: 'https://vignaniit.edu.in/campus-life',
  },
  {
    name: 'Temple',
    category: 'Spiritual Landmark',
    description:
      'Vinayaka Temple along the south-west compound wall. Approximate reference (~17.70896, 83.16531) pending on-site phone GPS confirmation.',
    sourceUrl: 'https://vignaniit.edu.in/campus-life',
  },
  {
    name: 'Parking Area',
    category: 'Transport & Access',
    description:
      'Designated two-wheeler parking lot immediately west of the Main Entrance gate (~17.70928, 83.16578). Follow on-campus signage for specific bays.',
    sourceUrl: 'https://vignaniit.edu.in/campus-life',
  },
];

/** Connected walkable campus network aligned with OSM service roads and satellite paths */
export const ROUTE_NODES: RouteNode[] = [
  // Building entrance nodes
  { id: 'n_hst_s', label: 'Main Entrance Gate', latitude: 17.70912, longitude: 83.16618, type: 'entrance' },
  { id: 'n_adm', label: 'Main Block & Admin Portico', latitude: 17.71012, longitude: 83.16595, type: 'entrance' },
  { id: 'n_hum', label: 'Seminar Halls / Visvesvaraya Entrance', latitude: 17.70993, longitude: 83.16592, type: 'entrance' },
  { id: 'n_lib', label: 'Central Library Entrance', latitude: 17.71042, longitude: 83.1659, type: 'entrance' },
  { id: 'n_phy', label: 'Solar Park (Main Block NE Wing)', latitude: 17.71052, longitude: 83.16612, type: 'entrance' },
  { id: 'n_can', label: 'Annapoorna Cafeteria Walkway', latitude: 17.71128, longitude: 83.16532, type: 'entrance' },
  { id: 'n_hst_n', label: 'Ladies Hostel Entrance', latitude: 17.7127, longitude: 83.16427, type: 'entrance' },
  { id: 'n_eng', label: 'Dharithri Block East Entrance', latitude: 17.7109, longitude: 83.16408, type: 'entrance' },
  { id: 'n_aud', label: 'VIIT Ground East Access', latitude: 17.71044, longitude: 83.16508, type: 'entrance' },
  { id: 'n_csl', label: 'Mech & Civil Labs Access', latitude: 17.70962, longitude: 83.16395, type: 'entrance' },
  { id: 'n_ground_2', label: 'Ground 2 East Access', latitude: 17.71016, longitude: 83.16648, type: 'entrance' },
  { id: 'n_ground_3', label: 'Ground 3 West Access', latitude: 17.7109, longitude: 83.16655, type: 'entrance' },
  { id: 'n_ground_4', label: 'Ground 4 Basketball Court Access', latitude: 17.70972, longitude: 83.16622, type: 'entrance' },

  // Campus road & walkway junctions (OSM ways 881877735, 883177620, 883177621, 883177622, 881877733)
  { id: 'j_ent_gate', label: 'Main Gate Courtyard', latitude: 17.70932, longitude: 83.16604, type: 'plaza' },
  { id: 'j_park_w', label: 'Parking Area Path', latitude: 17.70932, longitude: 83.16578, type: 'junction' },
  { id: 'j_lawn_s', label: 'Assembly Lawn South-West', latitude: 17.70965, longitude: 83.16575, type: 'plaza' },
  { id: 'j_lawn_n', label: 'Main Block Front Walkway', latitude: 17.70996, longitude: 83.16562, type: 'plaza' },

  { id: 'j_east_south', label: 'Ground 4 & Ground 2 East Path', latitude: 17.70995, longitude: 83.16645, type: 'junction' },
  { id: 'j_east_road', label: 'Bus Bay Road (East of Main Block)', latitude: 17.71048, longitude: 83.16655, type: 'junction' },
  { id: 'j_east_north', label: 'North-East Campus Road', latitude: 17.71138, longitude: 83.16655, type: 'junction' },

  { id: 'j_mb_north', label: 'Main Block North Walkway', latitude: 17.71082, longitude: 83.16578, type: 'plaza' },
  { id: 'j_canteen_jct', label: 'Cafeteria Road Junction', latitude: 17.71135, longitude: 83.1654, type: 'junction' },
  { id: 'j_north_spine', label: 'Central North-South Road', latitude: 17.71142, longitude: 83.16506, type: 'junction' },
  { id: 'j_hostel_jct', label: 'North Field Crossroads', latitude: 17.71254, longitude: 83.16505, type: 'junction' },
  { id: 'j_hostel_w', label: 'Ladies Hostel Approach Road', latitude: 17.71252, longitude: 83.1643, type: 'junction' },

  { id: 'j_track_s', label: 'South Ground Connector', latitude: 17.70978, longitude: 83.16545, type: 'junction' },
  { id: 'j_track_se', label: 'VIIT Ground South-East', latitude: 17.70982, longitude: 83.16512, type: 'junction' },
  { id: 'j_track_sw', label: 'VIIT Ground South-West', latitude: 17.70976, longitude: 83.16435, type: 'junction' },
  { id: 'j_west_south', label: 'West Campus Corner', latitude: 17.70976, longitude: 83.164, type: 'junction' },
  { id: 'j_dhb_south', label: 'Dharithri South Walkway', latitude: 17.71045, longitude: 83.164, type: 'junction' },
  { id: 'j_dhb_north', label: 'Dharithri North Corner', latitude: 17.71122, longitude: 83.16407, type: 'junction' },
  { id: 'j_track_n', label: 'Ground North-West Road', latitude: 17.71141, longitude: 83.16425, type: 'junction' },
  { id: 'j_track_ne', label: 'Ground North-East Road', latitude: 17.71142, longitude: 83.16465, type: 'junction' },
];

export function haversineMeters(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

const nodeLookup = new Map(ROUTE_NODES.map((n) => [n.id, n]));

function edge(from: string, to: string, pathName: string, covered = false): RouteEdge {
  const a = nodeLookup.get(from)!;
  const b = nodeLookup.get(to)!;
  return {
    id: `e_${from}_${to}`,
    from,
    to,
    distanceMeters: Math.max(8, haversineMeters([a.latitude, a.longitude], [b.latitude, b.longitude])),
    pathName,
    covered,
  };
}

export const ROUTE_EDGES: RouteEdge[] = [
  // Main Entrance → Main Block spine
  edge('n_hst_s', 'j_ent_gate', 'Main Entrance Driveway'),
  edge('j_ent_gate', 'j_park_w', 'Parking Area Access Path'),
  edge('j_ent_gate', 'j_lawn_s', 'Assembly Lawn Walkway'),
  edge('j_ent_gate', 'j_east_south', 'Ground 4 East Path'),
  edge('j_park_w', 'j_lawn_s', 'Parking–Lawn Link'),

  // Assembly Lawn → Main Block interior / wings
  edge('j_lawn_s', 'n_hum', 'Seminar Halls Front Path'),
  edge('j_lawn_s', 'j_lawn_n', 'Main Block West Approach'),
  edge('j_lawn_s', 'j_track_s', 'Ground–Lawn Connector'),
  edge('j_lawn_n', 'n_hum', 'Main Block South Veranda', true),
  edge('n_hum', 'n_adm', 'Main Block Central Ramp', true),
  edge('n_adm', 'n_lib', 'Central Library Corridor', true),
  edge('n_lib', 'n_phy', 'Main Block East Wing Corridor', true),
  edge('n_adm', 'n_phy', 'Main Block–Solar Wing Corridor', true),

  // East campus bus road around Main Block & Grounds 2, 3, 4
  edge('j_ent_gate', 'n_ground_4', 'Main Gate–Ground 4 Path'),
  edge('j_lawn_s', 'n_ground_4', 'Assembly Lawn–Ground 4 Path'),
  edge('n_ground_4', 'j_east_south', 'Ground 4 East Path'),
  edge('j_east_south', 'n_ground_2', 'Ground 2 South Approach'),
  edge('n_ground_2', 'j_east_road', 'East Campus Service Road'),
  edge('j_east_road', 'n_phy', 'Solar Wing East Approach'),
  edge('j_east_road', 'n_ground_3', 'Ground 3 South Road'),
  edge('n_ground_3', 'j_east_north', 'Ground 3 West Road'),
  edge('j_east_north', 'j_canteen_jct', 'North-East Campus Road'),

  // Main Block north → Cafeteria → Ladies Hostel
  edge('n_lib', 'j_mb_north', 'Main Block North Exit', true),
  edge('n_phy', 'j_mb_north', 'North-East Veranda Link', true),
  edge('j_mb_north', 'j_canteen_jct', 'Main Block–Cafeteria Walkway'),
  edge('j_canteen_jct', 'n_can', 'Annapoorna Cafeteria Approach'),
  edge('n_can', 'j_north_spine', 'Cafeteria West Path'),
  edge('j_canteen_jct', 'j_north_spine', 'North Campus Road'),
  edge('j_north_spine', 'j_hostel_jct', 'Central North-South Road'),
  edge('j_hostel_jct', 'j_hostel_w', 'Ladies Hostel Road'),
  edge('j_hostel_w', 'n_hst_n', 'Ladies Hostel Entrance'),

  // Perimeter paths around VIIT Ground (never cutting across oval track)
  edge('j_lawn_n', 'j_track_s', 'Main Block–Ground Path'),
  edge('j_track_s', 'j_track_se', 'VIIT Ground South Path'),
  edge('j_track_se', 'n_aud', 'VIIT Ground East Perimeter'),
  edge('n_aud', 'j_north_spine', 'VIIT Ground North-East Walk'),
  edge('j_track_se', 'j_track_sw', 'VIIT Ground South Road'),
  edge('j_track_sw', 'j_west_south', 'South-West Campus Road'),
  edge('j_west_south', 'n_csl', 'Mechanical & Civil Labs Approach'),
  edge('j_west_south', 'j_dhb_south', 'West Perimeter Path'),
  edge('j_dhb_south', 'n_eng', 'Dharithri Block South Walk'),
  edge('n_eng', 'j_dhb_north', 'Dharithri Block North Walk'),
  edge('j_dhb_north', 'j_track_n', 'Ground North-West Junction'),
  edge('j_track_n', 'j_track_ne', 'VIIT Ground North Road'),
  edge('j_track_ne', 'j_north_spine', 'VIIT Ground North-East Road'),
];

/** Real OSM campus boundary & feature overlays (shown in Twin/Dark overlay modes) */
export const CAMPUS_LANDSCAPE = {
  boundary: [
    [17.709094, 83.164036],
    [17.709521, 83.165549],
    [17.708859, 83.165259],
    [17.709092, 83.166091],
    [17.709478, 83.167523],
    [17.709542, 83.167711],
    [17.709746, 83.167925],
    [17.710712, 83.166815],
    [17.712005, 83.167043],
    [17.712196, 83.167046],
    [17.712541, 83.166877],
    [17.712554, 83.166641],
    [17.712498, 83.165777],
    [17.712695, 83.165635],
    [17.713627, 83.164937],
    [17.713165, 83.164455],
    [17.712973, 83.163899],
    [17.711972, 83.16376],
    [17.711481, 83.163709],
    [17.710536, 83.163644],
    [17.710099, 83.163645],
    [17.709917, 83.163645],
  ] as [number, number][],
  centralQuad: [
    [17.709967, 83.166014],
    [17.709797, 83.166218],
    [17.70947, 83.165916],
    [17.70964, 83.165713],
  ] as [number, number][],
  northGarden: [
    [17.71226, 83.1644],
    [17.71226, 83.16492],
    [17.71168, 83.16492],
    [17.71168, 83.1644],
  ] as [number, number][],
  westLawn: [
    [17.71028, 83.16622],
    [17.71028, 83.16645],
    [17.71002, 83.16645],
    [17.71002, 83.16622],
  ] as [number, number][],
  parkingWest: [
    [17.70945, 83.16562],
    [17.70945, 83.16596],
    [17.70914, 83.16596],
    [17.70914, 83.16562],
  ] as [number, number][],
  parkingEast: [
    [17.709799, 83.166267],
    [17.709606, 83.166497],
    [17.709473, 83.166374],
    [17.709665, 83.166144],
  ] as [number, number][],
  reflectingPond: [17.71012, 83.16595] as [number, number],
};
