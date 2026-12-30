export interface ViitKnowledgeSource {
  label: string;
  url: string;
}

export interface ViitKnowledgeEntry {
  id: string;
  title: string;
  category: string;
  keywords: string[];
  /** Linked interactive map building ID, or null if exact map position is not yet verified/placed */
  mappedBuildingId: string | null;
  /** Linked 360° explorer scene ID, if a matching demo panorama scene exists */
  sceneId: string | null;
  answer: string;
  facts?: string[];
  isDirectionIntent?: boolean;
  sources: ViitKnowledgeSource[];
}

export const VIIT_OFFICIAL_LINKS = {
  home: 'https://vignaniit.edu.in',
  campusLife: 'https://vignaniit.edu.in/campus-life',
  academicInfra: 'https://vignaniit.edu.in/academic-infrastructure',
  library: 'https://vignaniit.edu.in/library',
  cafeteria: 'https://vignaniit.edu.in/cafeteria',
  hostels: 'https://vignaniit.edu.in/hostels',
} as const;

export const VIIT_UNKNOWN_FALLBACK =
  "I don't have verified information about this yet. Please check the official VIIT website.";

export const VIIT_SUGGESTED_QUESTIONS: string[] = [
  'Where is the Central Library?',
  'How do I reach Dharithri Block?',
  'Where is Annapoorna Cafeteria?',
  'Where is the Main Entrance?',
  'Where are the Mechanical and Civil Laboratories?',
  'Where is the Administrative Office?',
  'How can I reach the seminar halls?',
  'What facilities are available on campus?',
];

export const VIIT_KNOWLEDGE_BASE: ViitKnowledgeEntry[] = [
  {
    id: 'central-library',
    title: 'Central Library',
    category: 'Library',
    keywords: [
      'library',
      'central library',
      'books',
      'journals',
      'e-journals',
      'ezlib',
      'reading',
      'study',
      'digital library',
      'book bank',
      'ieee',
      'elsevier',
    ],
    mappedBuildingId: 'lib',
    sceneId: 'library-atrium',
    answer:
      'The Central Library at Vignan\'s Institute of Information Technology (VIIT) is the institute\'s automated central knowledge hub spanning 2,220 sq. m. with seating for over 310 students. You can select it on the campus map to choose your starting point and plan a walking route with written or voice-guided directions.',
    facts: [
      'Area: 2,220 sq. m. | Seating capacity: 310+ students',
      'Automated with EZLIB software, Barcode technology & Gate Keeper management',
      '60,357 total volumes, 11,548 titles & 664 Student Book Bank volumes',
      '2,438 project reports, 1,680 CDs/DVDs, 125 hard-copy periodicals & 1,250 bound volumes',
      'Digital section: 60 systems on 100 Mbps dedicated internet',
      '6,226 e-books (plus 380 McGraw-Hill e-books) & 6,762+ e-journals (DELNET, INFLIBNET-N-LIST, IEEE, Elsevier, J-Gate, ASCE, ASME)',
      'Note: Exact day-to-day operational hours and GPS coordinates are not listed in this local dataset — please verify on the official VIIT website.',
    ],
    sources: [{ label: 'VIIT Central Library', url: VIIT_OFFICIAL_LINKS.library }],
  },
  {
    id: 'dharithri-block',
    title: 'Dharithri Block',
    category: 'Academic Block',
    keywords: ['dharithri', 'dharithri block', 'dhb', 'academic block', 'classroom', 'classrooms'],
    mappedBuildingId: 'eng',
    sceneId: 'engineering-plaza',
    answer:
      'Dharithri Block is a primary campus academic landmark at VIIT used for engineering departments, ICT-enabled classrooms, and collaborative learning spaces. Open it on the map to choose your starting location and launch written or voice-guided directions (note: the map uses an illustrative campus layout, not official GPS coordinates).',
    facts: [
      'Prominent VIIT academic block housing classrooms and collaborative spaces',
      'Exact room numbers, department floor assignments, and GPS coordinates are not verified in this local dataset',
    ],
    sources: [
      { label: 'VIIT Academic Infrastructure', url: VIIT_OFFICIAL_LINKS.academicInfra },
      { label: 'VIIT Official Website', url: VIIT_OFFICIAL_LINKS.home },
    ],
  },
  {
    id: 'main-block',
    title: 'VIIT Main Block',
    category: 'Main Landmark',
    keywords: ['main block', 'viit main block', 'main building', 'central block'],
    mappedBuildingId: 'adm',
    sceneId: 'quad-overview',
    answer:
      'The VIIT Main Block is a central landmark on the Vignan\'s Institute of Information Technology campus associated closely with core administrative and institutional operations. Select it on the map to pick your starting location and start guided directions.',
    facts: [
      'Central campus landmark linked with institutional and administrative operations',
      'Illustrative map position only — check official VIIT signage when on campus',
    ],
    sources: [
      { label: 'VIIT Academic Infrastructure', url: VIIT_OFFICIAL_LINKS.academicInfra },
      { label: 'VIIT Official Website', url: VIIT_OFFICIAL_LINKS.home },
    ],
  },
  {
    id: 'administrative-office',
    title: 'Administrative Office',
    category: 'Administration',
    keywords: ['administrative', 'admin office', 'administration', 'admin', 'office', 'admissions', 'services'],
    mappedBuildingId: 'adm',
    sceneId: 'quad-overview',
    answer:
      'The Administrative Office operates within VIIT\'s central campus administrative zone (mapped with VIIT Main Block in our illustrative layout) to support institutional leadership, academic operations, and student services. Open it on the map to pick your starting point and follow guided directions.',
    facts: [
      'Handles institutional administration and student-service coordination',
      'Specific counter timings and room numbers are not verified in this local dataset — check vignaniit.edu.in for updates',
    ],
    sources: [
      { label: 'VIIT Academic Infrastructure', url: VIIT_OFFICIAL_LINKS.academicInfra },
      { label: 'VIIT Official Website', url: VIIT_OFFICIAL_LINKS.home },
    ],
  },
  {
    id: 'cafeteria',
    title: 'Cafeteria Zone (Annapoorna)',
    category: 'Dining',
    keywords: ['canteen', 'cafeteria', 'annapoorna', 'food', 'dining', 'snacks', 'meals', 'lunch', 'breakfast', 'eat', 'tea', 'coffee'],
    mappedBuildingId: 'can',
    sceneId: 'commons-canteen',
    answer:
      'VIIT\'s campus dining hub is known as the Annapoorna Cafeteria (Cafeteria Zone). It serves a variety of meals, snacks, and beverages in clean seating areas focused on hygiene, nutrition, and student-friendly pricing.',
    facts: [
      'Official name: Annapoorna Cafeteria',
      'Focuses on hygiene, nutrition, and balanced meals/snacks for students and faculty',
      'Menu pricing and exact daily timings are not listed in this local dataset',
    ],
    sources: [{ label: 'VIIT Cafeteria', url: VIIT_OFFICIAL_LINKS.cafeteria }],
  },
  {
    id: 'mech-civil-labs',
    title: 'Mechanical and Civil Laboratories',
    category: 'Laboratories',
    keywords: [
      'mechanical',
      'civil',
      'laboratory',
      'laboratories',
      'lab',
      'labs',
      'workshop',
      'workshops',
      'mcl',
      'practical',
    ],
    mappedBuildingId: 'csl',
    sceneId: 'cs-lab-interior',
    answer:
      'The Mechanical and Civil Laboratories are dedicated campus zones equipped with specialized machinery, apparatus, and workshop setups supporting practical engineering education and research. You can select this zone on the map to choose your starting point and start guided navigation.',
    facts: [
      'Dedicated laboratory & workshop zone for Mechanical and Civil Engineering practicals',
      'Exact lab room numbers, equipment inventories, and faculty room details are not verified in this local dataset',
    ],
    sources: [{ label: 'VIIT Academic Infrastructure', url: VIIT_OFFICIAL_LINKS.academicInfra }],
  },
  {
    id: 'seminar-halls',
    title: 'Seminar Halls',
    category: 'Academic Venue',
    keywords: ['seminar', 'seminar hall', 'seminar halls', 'conference', 'guest lecture', 'symposium', 'symposia', 'event hall', 'hall'],
    mappedBuildingId: 'hum',
    sceneId: 'auditorium-plaza',
    answer:
      'VIIT maintains multiple well-equipped Seminar Halls integrated across the campus for guest lectures, departmental symposia, pre-placement training, and faculty development programs. Open Seminar Halls on the map to choose your starting location and get written or voice-guided directions.',
    facts: [
      'Used for guest lectures, technical symposia, workshops, and placement training',
      'Specific hall room numbers or booking schedules are not verified in this local dataset — check the official VIIT website',
    ],
    sources: [{ label: 'VIIT Academic Infrastructure', url: VIIT_OFFICIAL_LINKS.academicInfra }],
  },
  {
    id: 'ladies-hostel',
    title: 'Ladies Hostel & Residential Hostels',
    category: 'Hostels',
    keywords: ['hostel', 'hostels', 'ladies hostel', 'girls hostel', 'boys hostel', 'accommodation', 'sarojini naidu', 'residence', 'stay'],
    mappedBuildingId: 'hst-n',
    sceneId: null,
    answer:
      'VIIT provides separate, secure residential hostels for girls and boys, including the campus Ladies Hostel and additional designated facilities. Amenities include high-speed Wi-Fi, TV/DTH recreational lounges, security, and hygienic mess facilities.',
    facts: [
      'Girls Hostels: Sarojini Naidu Girls Hostel (~726), FakirTakiya (~100), Kurmannapalem-1 (~50) & 2 (~60), Simon Nagar-1 (~64) & 2 (~34)',
      'Boys Hostels: Sathivani Palem (~220), Vignan International Boy\'s Hostel-1 (~100), 2 (~35) & 3 (~40)',
      'Amenities: High-speed Wi-Fi, TV lounges with DTH, security, and mess facilities',
    ],
    sources: [{ label: 'VIIT Hostels', url: VIIT_OFFICIAL_LINKS.hostels }],
  },
  {
    id: 'main-entrance',
    title: 'Main Entrance',
    category: 'Campus Entry',
    keywords: ['main entrance', 'entrance', 'gate', 'main gate', 'entry'],
    mappedBuildingId: 'hst-s',
    sceneId: 'quad-overview',
    answer:
      'The Main Entrance is the primary access point to Vignan\'s Institute of Information Technology (VIIT), Visakhapatnam. Select it on the map as your starting point or destination to plan walking directions across the illustrative campus layout.',
    facts: ['Primary entry point on the VIIT campus layout'],
    sources: [{ label: 'VIIT Campus Life', url: VIIT_OFFICIAL_LINKS.campusLife }],
  },
  {
    id: 'viit-ground',
    title: 'VIIT Ground',
    category: 'Sports & Grounds',
    keywords: ['viit ground', 'ground', 'sports', 'playground', 'cricket', 'football', 'volleyball', 'athletics', 'outdoor'],
    mappedBuildingId: 'aud',
    sceneId: 'auditorium-plaza',
    answer:
      'VIIT Ground is a primary outdoor sports and open-air campus area supporting physical education, outdoor games, athletic events, and student gatherings. VIIT also includes Ground 2, Ground 3, and Ground 4 across the campus premises.',
    facts: [
      'Outdoor sports & open-air campus venue for physical education and student events',
      'Additional grounds on campus: Ground 2, Ground 3, and Ground 4',
    ],
    sources: [{ label: 'VIIT Campus Life', url: VIIT_OFFICIAL_LINKS.campusLife }],
  },
  {
    id: 'other-grounds',
    title: 'Ground 2, Ground 3 & Ground 4',
    category: 'Sports & Grounds',
    keywords: ['ground 2', 'ground 3', 'ground 4', 'grounds', 'other grounds', 'fields'],
    mappedBuildingId: null,
    sceneId: null,
    answer:
      'Ground 2, Ground 3, and Ground 4 are recognized outdoor open-air and sports areas on the VIIT campus layout. Exact GPS coordinates and mapped walkways for these individual grounds are not verified in this local dataset, so they are listed for reference without fabricated map pins.',
    facts: [
      'Recognized VIIT campus outdoor sports/activity zones',
      'Please check on-campus signage or the official VIIT website for exact ground assignments',
    ],
    sources: [{ label: 'VIIT Campus Life', url: VIIT_OFFICIAL_LINKS.campusLife }],
  },
  {
    id: 'solar-park',
    title: 'Solar Park',
    category: 'Green Campus',
    keywords: ['solar park', 'solar', 'green energy', 'renewable', 'sustainability'],
    mappedBuildingId: 'phy',
    sceneId: null,
    answer:
      'Vignan\'s Solar Park is part of VIIT\'s green campus and sustainable energy infrastructure. You can view it on the illustrative campus map and start directions from any mapped point.',
    facts: ['Part of VIIT\'s sustainability and renewable-energy campus initiatives'],
    sources: [{ label: 'VIIT Campus Life', url: VIIT_OFFICIAL_LINKS.campusLife }],
  },
  {
    id: 'temple',
    title: 'Campus Temple',
    category: 'Landmark',
    keywords: ['temple', 'prayer', 'spiritual', 'mandir'],
    mappedBuildingId: null,
    sceneId: null,
    answer:
      'The Temple is a recognized spiritual landmark within the VIIT campus premises. Exact verified GPS coordinates for the Temple are not included in this local dataset, so no fabricated map pin has been placed. Please check on-campus signage or the official VIIT website.',
    facts: ['Verified VIIT campus landmark'],
    sources: [{ label: 'VIIT Campus Life', url: VIIT_OFFICIAL_LINKS.campusLife }],
  },
  {
    id: 'parking-area',
    title: 'Parking Area',
    category: 'Transport & Access',
    keywords: ['parking', 'parking area', 'vehicle', 'bike', 'car', 'park'],
    mappedBuildingId: null,
    sceneId: null,
    answer:
      'VIIT maintains a designated Parking Area on campus for vehicle and transport management. Exact verified GPS coordinates for specific student or visitor bays are not included in this local dataset — please follow campus entrance signage or check the official VIIT website.',
    facts: ['Designated campus zone for vehicle parking and transport management'],
    sources: [{ label: 'VIIT Campus Life', url: VIIT_OFFICIAL_LINKS.campusLife }],
  },
  {
    id: 'campus-facilities',
    title: 'VIIT Campus Facilities Overview',
    category: 'Campus Overview',
    keywords: [
      'facilities',
      'amenities',
      'available',
      'campus life',
      'infrastructure',
      'overview',
      'what does viit have',
      'what facilities',
      'clubs',
      'internet',
      'wifi',
    ],
    mappedBuildingId: null,
    sceneId: 'quad-overview',
    answer:
      'Based on official Vignan\'s Institute of Information Technology (VIIT) pages, campus facilities span academic, residential, dining, library, sports, and green-campus zones:',
    facts: [
      'Academic: ICT-enabled smart classrooms, department labs, Mechanical & Civil Laboratories, >1 Gbps internet & LMS',
      'Library: 2,220 sq. m. Central Library (310+ seats, EZLIB automation, 60,357 volumes, 6,762+ e-journals)',
      'Venues: Seminar Halls for lectures, symposia, and placement training',
      'Dining: Annapoorna Cafeteria serving hygienic meals, snacks, and beverages',
      'Hostels: Separate girls and boys hostels with Wi-Fi, TV/DTH lounges, security & mess',
      'Sports & Grounds: VIIT Ground, Ground 2, Ground 3 & Ground 4',
      'Landmarks & Utilities: Dharithri Block, VIIT Main Block, Administrative Office, Main Entrance, Solar Park, Temple & Parking Area',
      'Student Life: Clubs, IEEE/CSI chapters, technical symposia, cultural fests & sports meets',
    ],
    sources: [
      { label: 'VIIT Campus Life', url: VIIT_OFFICIAL_LINKS.campusLife },
      { label: 'VIIT Academic Infrastructure', url: VIIT_OFFICIAL_LINKS.academicInfra },
      { label: 'VIIT Central Library', url: VIIT_OFFICIAL_LINKS.library },
      { label: 'VIIT Cafeteria', url: VIIT_OFFICIAL_LINKS.cafeteria },
      { label: 'VIIT Hostels', url: VIIT_OFFICIAL_LINKS.hostels },
    ],
  },
  {
    id: 'about-viit',
    title: "About Vignan's Institute of Information Technology (VIIT)",
    category: 'FAQ',
    keywords: ['about viit', 'viit', 'vignan', 'where is viit', 'duvvada', 'visakhapatnam', 'vizag', 'address', 'college'],
    mappedBuildingId: 'adm',
    sceneId: 'quad-overview',
    answer:
      "Vignan's Institute of Information Technology (VIIT) is located at Duvvada, Visakhapatnam. This navigator brings together verified public campus information from vignaniit.edu.in with an interactive route planner, voice-guided walkthrough, simulated 360° preview, and Ask VIIT assistant.",
    facts: [
      'Official portal: https://vignaniit.edu.in',
      'Location: Duvvada, Visakhapatnam',
      'Note: Specific department room numbers, live schedules, and surveyed GPS coordinates are not stored in this prototype.',
    ],
    sources: [{ label: 'VIIT Official Website', url: VIIT_OFFICIAL_LINKS.home }],
  },
  {
    id: 'gps-data-accuracy',
    title: 'Data Accuracy & GPS Disclaimer',
    category: 'Transparency',
    keywords: ['gps', 'real gps', 'real time', 'live tracking', 'coordinates', 'accurate', 'verified', 'demo', 'simulated', '360 real'],
    mappedBuildingId: null,
    sceneId: null,
    answer:
      'For honesty and transparency during this hackathon demo: building descriptions and library/hostel/cafeteria facts come from official VIIT web pages, while map coordinates, walkway paths, and wide-angle 360° preview scenes are clearly labeled as illustrative/simulated prototype data.',
    facts: [
      'Verified: Official VIIT landmark names, library stats (2,220 sq. m., 60,357 volumes, 310+ seats), Annapoorna Cafeteria, hostel lists & capacities',
      'Simulated / Placeholder: Map coordinates, connected demo walkways, and wide-angle 360° previews',
      'No real-time GPS tracking is claimed; voice navigation provides step-by-step guided previews',
    ],
    sources: [
      { label: 'VIIT Academic Infrastructure', url: VIIT_OFFICIAL_LINKS.academicInfra },
      { label: 'VIIT Official Website', url: VIIT_OFFICIAL_LINKS.home },
    ],
  },
];
