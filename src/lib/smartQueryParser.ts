import {
  INDOOR_HOTSPOTS,
  INDOOR_TYPE_META,
  IndoorHotspot,
} from '../data/academicBlockFloorPlans';
import { CATEGORIES } from '../data/campusData';
import { CampusBuilding } from '../types/campus';

export interface SmartDestinationMatch {
  kind: 'room' | 'building';
  id: string;
  label: string;
  code: string;
  subtitle: string;
  floor?: number;
  wing?: string;
  score: number;
  matchReason: string;
  room?: IndoorHotspot;
  building?: CampusBuilding;
}

export interface SmartQueryResult {
  rawQuery: string;
  cleanedQuery: string;
  liftOnly: boolean;
  status: 'empty' | 'exact' | 'ambiguous' | 'none';
  bestMatch: SmartDestinationMatch | null;
  suggestions: SmartDestinationMatch[];
}

const LEADING_INTENT_PATTERNS = [
  /^(?:please\s+)?(?:take|guide|lead|bring|navigate|route|direct)\s+(?:me\s+)?(?:to|towards?)\s+(?:the\s+)?(?:room\s+where\s+(?:i|we)\s+can\s+(?:find|access|visit|use)\s+(?:the\s+)?|place\s+where\s+(?:i|we)\s+can\s+find\s+(?:the\s+)?)?/i,
  /^(?:where\s+can\s+(?:i|we)\s+(?:find|access|visit)\s+(?:the\s+)?)/i,
  /^(?:how\s+(?:do\s+i|to)\s+(?:get|go|reach)\s+(?:to\s+)?(?:the\s+)?)/i,
  /^(?:where\s+is\s+(?:the\s+)?)/i,
  /^(?:which\s+(?:room|floor)\s+is\s+(?:the\s+)?)/i,
  /^(?:show\s+(?:me\s+)?(?:the\s+)?(?:way\s+to\s+)?)/i,
  /^(?:find|locate|search(?:\s+for)?|go\s+to|directions?\s+(?:to|for)|route\s+(?:to|for))\s+(?:the\s+)?/i,
  /^(?:i\s+(?:want|need)\s+to\s+(?:go|get|visit)\s+(?:to\s+)?(?:the\s+)?)/i,
  /^(?:can\s+you\s+(?:take|guide|show)\s+me\s+(?:to\s+)?(?:the\s+)?)/i,
  /^(?:room\s+where\s+(?:i|we)\s+can\s+find\s+(?:the\s+)?)/i,
];

const MULTILINGUAL_STRIP_PHRASES = [
  // Hindi navigation phrases (Devanagari)
  'मुझे',
  'मुझको',
  'हमें',
  'ले चलो',
  'ले जाओ',
  'ले चलिए',
  'ले जाइए',
  'रास्ता दिखाओ',
  'रास्ता बताओ',
  'दिखाओ',
  'दिखाइए',
  'बताओ',
  'जाना है',
  'जाना चाहता हूँ',
  'कहाँ है',
  'कहा है',
  'किधर है',
  'लिफ्ट से',
  'लिफ्ट द्वारा',
  'लिफ्ट उपयोग करके',
  'कमरा नंबर',
  'कमरा',
  'के लिए',
  'तक',
  'को',
  'पर',
  'में',
  'का रास्ता',
  'की ओर',
  // Telugu navigation phrases (Telugu script)
  'తీసుకెళ్ళండి',
  'తీసుకెళ్లు',
  'తీసుకువెళ్ళండి',
  'దారి చూపండి',
  'దారి చెప్పండి',
  'చూపించండి',
  'చూపించు',
  'ఎక్కడ ఉంది',
  'ఎక్కడ',
  'వెళ్ళాలి',
  'వెళ్లాలి',
  'వెళ్ళాలనుకుంటున్నాను',
  'నాకు',
  'నేను',
  'లిఫ్ట్‌లో',
  'లిఫ్ట్ ద్వారా',
  'లిఫ్ట్ తో',
  'లిఫ్ట్ ఉపయోగించి',
  'గది సంఖ్య',
  'గది',
  'వరకు',
  'కి వెళ్ళండి',
  'కు వెళ్ళండి',
];

const LIFT_KEYWORDS =
  /\b(?:lift|elevator|wheelchair|step[- ]?free|accessible)\b|लिफ्ट|एलिवेटर|व्हीलचेयर|లిఫ్ట్|ఎలివేటర్|వీల్‌చైర్|వీల్చైర్/i;

const ALIASES: Record<string, string[]> = {
  'f2-g02': [
    'library',
    'central library',
    'reading room',
    'g02',
    'g-02',
    'g 02',
    // Hindi
    'सेंट्रल लाइब्रेरी',
    'लाइब्रेरी',
    'पुस्तकालय',
    'केंद्रीय पुस्तकालय',
    // Telugu
    'సెంట్రల్ లైబ్రరీ',
    'లైబ్రరీ',
    'గ్రంథాలయం',
    'కేంద్ర గ్రంథాలయం',
  ],
  'f3-g03': [
    'aryabatta',
    'aryabhatta',
    'aryabatta center',
    'g03',
    'g-03',
    'g 03',
    'आर्यभट्ट',
    'आर्यभट्ट सेंटर',
    'ఆర్యభట్ట',
    'ఆర్యభట్ట సెంటర్',
  ],
  'f4-g04': [
    'abdul kalam',
    'kalam center',
    'g04',
    'g-04',
    'g 04',
    'अब्दुल कलाम',
    'कलाम सेंटर',
    'అబ్దుల్ కలాం',
    'కలాం సెంటర్',
  ],
  'f1-c12': [
    'admin office',
    'administrative office',
    'admin',
    'office',
    'c12',
    'c-12',
    'c 12',
    'एडमिन ऑफिस',
    'प्रशासनिक कार्यालय',
    'ऑफिस',
    'అడ్మిన్ ఆఫీస్',
    'పరిపాలన కార్యాలయం',
    'ఆఫీస్',
  ],
  'f1-e12': [
    'idea lab',
    'innovation lab',
    'e12',
    'e-12',
    'e 12',
    'आइडिया लैब',
    'ఐడియా ల్యాబ్',
  ],
  'g-foyer': [
    'g foyer',
    'gfoyer',
    'g-foyer',
    'gee foyer',
    'foyer',
    'जी फोयर',
    'जीफोयर',
    'జి ఫోయర్',
    'జీ ఫోయర్',
  ],
  temple: [
    'temple',
    'vinayaka temple',
    'vinayaka',
    'ganesh temple',
    'shrine',
    'विनायक मंदिर',
    'मंदिर',
    'गणेश मंदिर',
    'వినాయక గుడి',
    'వినాయక ఆలయం',
    'గుడి',
    'దేవాలయం',
    'ఆలయం',
  ],
  hum: [
    'seminar hall',
    'seminar halls',
    'visvesvaraya hall',
    'seminar',
    'सेमिनार हॉल',
    'सेमिनार',
    'సెమినార్ హాల్',
    'సెమినార్ హాల్స్',
    'సెమినార్',
  ],
  can: [
    'cafeteria',
    'canteen',
    'annapoorna',
    'food',
    'mess',
    'कैंटीन',
    'कैफेटेरिया',
    'अन्नपूर्णा',
    'క్యాంటీన్',
    'కేఫెటేరియా',
    'అన్నపూర్ణ',
  ],
  'hst-s': [
    'main entrance',
    'entrance',
    'main gate',
    'gate',
    'मेन गेट',
    'मुख्य द्वार',
    'మెయిన్ గేట్',
    'ప్రధాన ద్వారం',
  ],
  'hst-n': [
    'ladies hostel',
    'girls hostel',
    'hostel',
    'लेडीज हॉस्टल',
    'हॉस्टल',
    'లేడీస్ హాస్టల్',
    'హాస్టల్',
  ],
  'parking-area': [
    'parking',
    'parking area',
    'bike parking',
    'vehicle parking',
    'पार्किंग',
    'पार्किंग एरिया',
    'పార్కింగ్',
    'పార్కింగ్ ఏరియా',
  ],
  eng: [
    'dharithri',
    'dharithri block',
    'dhb',
    'धरित्री',
    'धरित्री ब्लॉक',
    'ధరిత్రి',
    'ధరిత్రి బ్లాక్',
  ],
  phy: [
    'solar park',
    'solar',
    'renewable',
    'सोलर पार्क',
    'सोलर',
    'సోలార్ పార్క్',
    'సోలార్',
  ],
  aud: [
    'viit ground',
    'main ground',
    'ground 1',
    'cricket ground',
    'ग्राउंड',
    'मैदान',
    'గ్రౌండ్',
    'మైదానం',
  ],
  'ground-2': ['ground 2', 'g2', 'kho kho', 'ग्राउंड 2', 'గ్రౌండ్ 2'],
  'ground-3': ['ground 3', 'g3', 'volleyball', 'ग्राउंड 3', 'గ్రౌండ్ 3'],
  'ground-4': ['ground 4', 'g4', 'basketball', 'ग्राउंड 4', 'గ్రౌండ్ 4'],
  adm: [
    'main block',
    'academic block',
    'viit main block',
    'मेन ब्लॉक',
    'मुख्य ब्लॉक',
    'మెయిన్ బ్లాక్',
  ],
};

/** Keeps ASCII letters/digits, spaces, hyphens plus Devanagari (\u0900-\u097F) and Telugu (\u0C00-\u0C7F) */
function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[?.!,;:"'()[\]{}]+/g, ' ')
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function compactCode(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Strips English, Hindi, and Telugu natural-language navigation prefixes/suffixes
 * and optional lift-only qualifiers from a typed or spoken query.
 * Purely deterministic — no external AI API required.
 */
export function cleanNavigationQuery(raw: string): { cleaned: string; liftOnly: boolean } {
  const liftOnly = LIFT_KEYWORDS.test(raw);
  let text = normalize(raw);

  // Strip English trailing lift/accessibility phrases
  text = text
    .replace(/\b(?:using|by|via|with|through)\s+(?:the\s+)?(?:lift|elevator|wheelchair(?:\s+access)?)\b/gi, ' ')
    .replace(/\b(?:please|now|immediately|fast|quick)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip Hindi & Telugu conversational wrappers (preserving script aliases like सेंट्रल लाइब्रेरी / సెంట్రల్ లైబ్రరీ)
  for (const phrase of MULTILINGUAL_STRIP_PHRASES) {
    if (text.includes(phrase)) {
      text = text.split(phrase).join(' ');
    }
  }
  text = text.replace(/\s+/g, ' ').trim();

  // Strip Telugu postpositions glued to ASCII/Telugu words (e.g. "లైబ్రరీకి" -> "లైబ్రరీ", "ఆఫీస్‌కు" -> "ఆఫీస్")
  text = text
    .replace(/\u200c/g, '')
    .replace(/(కి|కు|లో|నుంచి|నుండి)$/u, '')
    .trim();

  // Run English leading-intent strips (twice in case nested e.g. "take me to the room where I can find the library")
  for (let pass = 0; pass < 2; pass++) {
    for (const pat of LEADING_INTENT_PATTERNS) {
      text = text.replace(pat, '').trim();
    }
  }
  text = text.replace(/^(?:the|room|classroom|lab|block|building)\s+/i, '').trim();
  text = text.replace(/\s+(?:room|classroom)$/i, '').trim();

  return { cleaned: text || normalize(raw), liftOnly };
}

function scoreRoom(room: IndoorHotspot, q: string, qCompact: string): { score: number; reason: string } | null {
  const codeNorm = normalize(room.code);
  const codeCmp = compactCode(room.code);
  const nameNorm = normalize(room.name);
  const wingNorm = normalize(room.wing);
  const typeLabel = normalize(INDOOR_TYPE_META[room.type].label);
  const descNorm = normalize(room.description ?? '');
  const floorTokens = `floor ${room.floor} f${room.floor}`;
  const fullHay = `${codeNorm} ${nameNorm} ${wingNorm} ${typeLabel} ${descNorm} ${floorTokens}`;

  if (qCompact.length >= 2 && codeCmp === qCompact) {
    return { score: 120, reason: 'Exact room number' };
  }
  if (`${codeNorm} ${nameNorm}` === q || `${nameNorm} ${codeNorm}` === q) {
    return { score: 118, reason: 'Exact room & name' };
  }
  const aliasList = ALIASES[room.id] ?? [];
  if (aliasList.some((a) => normalize(a) === q || (compactCode(a).length >= 2 && compactCode(a) === qCompact))) {
    return { score: 114, reason: 'Popular room match' };
  }
  if (nameNorm === q) {
    return { score: 112, reason: 'Exact room name' };
  }
  if (aliasList.some((a) => {
    const an = normalize(a);
    return an.length >= 3 && (q.includes(an) || (q.length >= 3 && an.includes(q)));
  })) {
    return { score: 86, reason: 'Language / alias match' };
  }
  if (qCompact.length >= 2 && codeCmp.startsWith(qCompact)) {
    return { score: 88, reason: 'Room number match' };
  }
  if (nameNorm.includes(q) && q.length >= 3) {
    return { score: 82, reason: 'Name match' };
  }

  const tokens = q.split(' ').filter((t) => t.length >= 2);
  if (tokens.length > 0 && tokens.every((t) => fullHay.includes(t) || (compactCode(t).length >= 2 && codeCmp.includes(compactCode(t))))) {
    return { score: 66, reason: 'Partial match' };
  }

  return null;
}

function scoreBuilding(
  building: CampusBuilding,
  q: string,
  qCompact: string
): { score: number; reason: string } | null {
  const nameNorm = normalize(building.name);
  const shortCmp = compactCode(building.shortCode);
  const idCmp = compactCode(building.id);
  const catLabel = normalize(CATEGORIES[building.category].label);
  const descNorm = normalize(building.description);
  const facNorm = normalize(building.facilities.join(' '));
  const roomsNorm = normalize(building.rooms.join(' '));
  const fullHay = `${nameNorm} ${shortCmp} ${catLabel} ${descNorm} ${facNorm} ${roomsNorm}`;

  if (nameNorm === q || (qCompact.length >= 2 && (idCmp === qCompact || shortCmp === qCompact))) {
    return { score: 110, reason: 'Exact building match' };
  }
  const aliasList = ALIASES[building.id] ?? [];
  if (aliasList.some((a) => normalize(a) === q || (compactCode(a).length >= 2 && compactCode(a) === qCompact))) {
    return { score: 105, reason: 'Campus landmark match' };
  }
  if (aliasList.some((a) => {
    const an = normalize(a);
    return an.length >= 3 && (q.includes(an) || (q.length >= 3 && an.includes(q)));
  })) {
    return { score: 78, reason: 'Language / keyword match' };
  }
  if (nameNorm.includes(q) && q.length >= 3) {
    return { score: 80, reason: 'Building name match' };
  }

  const tokens = q.split(' ').filter((t) => t.length >= 2);
  if (tokens.length > 0 && tokens.every((t) => fullHay.includes(t))) {
    return { score: 58, reason: 'Facility / description match' };
  }

  return null;
}

/**
 * Matches a natural-language (EN / HI / TE) or shorthand query against all campus buildings
 * (including G Foyer & Temple) and all 106 Main Block indoor hotspots.
 * Returns `ambiguous` when multiple close matches exist so the UI asks the user to confirm.
 */
export function parseSmartDestinationQuery(
  rawQuery: string,
  buildings: CampusBuilding[],
  limit = 10
): SmartQueryResult {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return {
      rawQuery,
      cleanedQuery: '',
      liftOnly: false,
      status: 'empty',
      bestMatch: null,
      suggestions: [],
    };
  }

  const { cleaned, liftOnly } = cleanNavigationQuery(trimmed);
  const qCompact = compactCode(cleaned);
  const matches: SmartDestinationMatch[] = [];

  for (const room of INDOOR_HOTSPOTS) {
    const scored = scoreRoom(room, cleaned, qCompact);
    if (!scored) continue;
    matches.push({
      kind: 'room',
      id: room.id,
      label: room.name,
      code: room.code,
      subtitle: `Main Block · Floor ${room.floor} · ${room.wing}`,
      floor: room.floor,
      wing: room.wing,
      score: scored.score,
      matchReason: scored.reason,
      room,
    });
  }

  for (const b of buildings) {
    const scored = scoreBuilding(b, cleaned, qCompact);
    if (!scored) continue;
    matches.push({
      kind: 'building',
      id: b.id,
      label: b.name,
      code: b.shortCode,
      subtitle: `${CATEGORIES[b.category].label}${!b.entryNodeId ? ' · Path Pending' : ''}`,
      score: scored.score,
      matchReason: scored.reason,
      building: b,
    });
  }

  matches.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
  const top = matches.slice(0, limit);

  if (top.length === 0) {
    return {
      rawQuery,
      cleanedQuery: cleaned,
      liftOnly,
      status: 'none',
      bestMatch: null,
      suggestions: [],
    };
  }

  const first = top[0];
  const second = top[1];
  // Prefer an exact indoor room over a same-named outdoor building landmark (e.g. "Central Library" -> G-02)
  // because unified navigation handles the entire outdoor + indoor journey automatically.
  const exactRoomBeatsDuplicateBuilding =
    Boolean(second) &&
    first.kind === 'room' &&
    second.kind === 'building' &&
    first.score >= 108 &&
    (normalize(first.label).includes(normalize(second.label)) ||
      normalize(second.label).includes(normalize(first.label)));
  const isExact =
    first.score >= 105 &&
    (!second || first.score - second.score >= 10 || exactRoomBeatsDuplicateBuilding);
  const isSingleStrong = top.length === 1 && first.score >= 70;

  return {
    rawQuery,
    cleanedQuery: cleaned,
    liftOnly,
    status: isExact || isSingleStrong ? 'exact' : 'ambiguous',
    bestMatch: isExact || isSingleStrong ? first : null,
    suggestions: top,
  };
}
