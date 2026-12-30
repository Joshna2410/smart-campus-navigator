import { CAMPUS_BUILDINGS } from '../data/campusData';
import {
  VIIT_KNOWLEDGE_BASE,
  VIIT_OFFICIAL_LINKS,
  VIIT_UNKNOWN_FALLBACK,
  ViitKnowledgeEntry,
  ViitKnowledgeSource,
} from '../data/viitKnowledgeBase';
import { parseSmartDestinationQuery } from './smartQueryParser';

export interface AskViitReply {
  id: string;
  matched: boolean;
  entryId: string | null;
  title: string;
  text: string;
  facts?: string[];
  mappedBuildingId: string | null;
  sceneId: string | null;
  unifiedRoomId?: string | null;
  liftOnly?: boolean;
  sources: ViitKnowledgeSource[];
  isDirectionRequest: boolean;
}

const DIRECTION_WORDS = [
  'how do i reach',
  'how can i reach',
  'how to reach',
  'how can i go',
  'guide me',
  'directions',
  'direction',
  'route',
  'navigate',
  'go to',
  'take me',
  'walk to',
  'way to',
  'where is',
  'where are',
  'locate',
  'find',
];

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Local verified knowledge-base engine for "Ask VIIT".
 * Never fabricates answers or calls an exposed frontend API key.
 * If no verified entry matches, returns the exact required fallback response.
 */
export function answerViitQuestion(rawQuestion: string): AskViitReply {
  const q = normalize(rawQuestion);
  const isDirectionRequest = DIRECTION_WORDS.some((w) => q.includes(w));

  if (!q) {
    return {
      id: `rep_${Date.now()}`,
      matched: false,
      entryId: null,
      title: 'Ask VIIT',
      text: 'Please type a question about VIIT campus locations, facilities, library, cafeteria, or hostels.',
      mappedBuildingId: null,
      sceneId: null,
      sources: [{ label: 'VIIT Official Website', url: VIIT_OFFICIAL_LINKS.home }],
      isDirectionRequest: false,
    };
  }

  // Explicitly refuse common unverified queries (fees, bus timings, placements stats, faculty phone)
  const unverifiedTopics = [
    'phone number',
    'mobile number',
    'email',
    'fee',
    'tuition',
    'bus timing',
    'bus route',
    'exam date',
    'holiday',
    'result',
    'cutoff',
    'placement package',
    'salary',
    'principal name',
    'dean name',
  ];
  if (unverifiedTopics.some((t) => q.includes(t))) {
    return {
      id: `rep_${Date.now()}`,
      matched: false,
      entryId: null,
      title: 'Unverified Information',
      text: VIIT_UNKNOWN_FALLBACK,
      mappedBuildingId: null,
      sceneId: null,
      sources: [{ label: 'Official VIIT Website', url: VIIT_OFFICIAL_LINKS.home }],
      isDirectionRequest: false,
    };
  }

  // First try deterministic EN / HI / TE smart room & facility resolution (e.g. G-02, Central Library, Admin Office, G Foyer)
  const smartMatch = parseSmartDestinationQuery(rawQuestion, CAMPUS_BUILDINGS, 5);
  if (smartMatch.status === 'exact' && smartMatch.bestMatch?.kind === 'room' && smartMatch.bestMatch.room) {
    const r = smartMatch.bestMatch.room;
    return {
      id: `rep_${Date.now()}`,
      matched: true,
      entryId: `room_${r.id}`,
      title: `${r.code} — ${r.name}`,
      text: `${r.name} (${r.code}) is inside VIIT Main Block on Floor ${r.floor} (${r.wing}). Tap "Navigate from Main Gate" below for one continuous outdoor-to-indoor route${smartMatch.liftOnly ? ' using the lift' : ''}.`,
      facts: [
        `Building: VIIT Main Block`,
        `Floor: Floor ${r.floor} · ${r.wing}`,
        ...(smartMatch.liftOnly ? ['Accessibility: Lift-only route enabled'] : []),
      ],
      mappedBuildingId: 'adm',
      sceneId: 'quad-overview',
      unifiedRoomId: r.id,
      liftOnly: smartMatch.liftOnly,
      sources: [{ label: 'VIIT Main Block Floor Plans (F1–F4)', url: VIIT_OFFICIAL_LINKS.home }],
      isDirectionRequest: true,
    };
  }

  if (
    smartMatch.status === 'exact' &&
    smartMatch.bestMatch?.kind === 'building' &&
    smartMatch.bestMatch.building &&
    (smartMatch.bestMatch.building.id === 'g-foyer' || smartMatch.bestMatch.building.id === 'temple')
  ) {
    const b = smartMatch.bestMatch.building;
    return {
      id: `rep_${Date.now()}`,
      matched: true,
      entryId: `bld_${b.id}`,
      title: b.name,
      text: `${b.description} Note: walking path data is currently Path Pending until on-site GPS verification is completed.`,
      facts: [
        `Status: Path Pending (no fabricated walking line drawn)`,
        ...(b.id === 'g-foyer'
          ? ['Location: Separate venue beside Seminar Halls (not on Main Block F1–F4)']
          : ['Location: South-west compound wall (approximate position)']),
      ],
      mappedBuildingId: b.id,
      sceneId: null,
      sources: [{ label: 'VIIT Campus Life', url: VIIT_OFFICIAL_LINKS.home }],
      isDirectionRequest: isDirectionRequest,
    };
  }

  if (smartMatch.status === 'ambiguous' && smartMatch.suggestions.length > 1 && isDirectionRequest) {
    const opts = smartMatch.suggestions.slice(0, 4);
    return {
      id: `rep_${Date.now()}`,
      matched: true,
      entryId: 'clarify',
      title: 'Which destination do you mean?',
      text: `I found ${smartMatch.suggestions.length} possible matches for "${smartMatch.cleanedQuery}". Please specify one of these so I don't guess:`,
      facts: opts.map((m) => `${m.code} — ${m.label} (${m.subtitle})`),
      mappedBuildingId: null,
      sceneId: null,
      sources: [{ label: 'VIIT Smart Campus Navigator', url: VIIT_OFFICIAL_LINKS.home }],
      isDirectionRequest: true,
    };
  }

  let bestEntry: ViitKnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of VIIT_KNOWLEDGE_BASE) {
    let score = 0;
    const titleNorm = normalize(entry.title);

    if (q.includes(titleNorm)) {
      score += 120;
    }

    for (const kw of entry.keywords) {
      const kwNorm = normalize(kw);
      if (q === kwNorm) {
        score += 110;
      } else if (kwNorm.includes(' ') && q.includes(kwNorm)) {
        score += 75;
      } else {
        const regex = new RegExp(`\\b${kwNorm}\\b`, 'i');
        if (regex.test(q)) {
          score += kwNorm.length >= 5 ? 36 : 24;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (!bestEntry || bestScore < 24) {
    return {
      id: `rep_${Date.now()}`,
      matched: false,
      entryId: null,
      title: 'Ask VIIT',
      text: VIIT_UNKNOWN_FALLBACK,
      mappedBuildingId: null,
      sceneId: null,
      sources: [{ label: 'Official VIIT Website', url: VIIT_OFFICIAL_LINKS.home }],
      isDirectionRequest: false,
    };
  }

  return {
    id: `rep_${Date.now()}`,
    matched: true,
    entryId: bestEntry.id,
    title: bestEntry.title,
    text: bestEntry.answer,
    facts: bestEntry.facts,
    mappedBuildingId: bestEntry.mappedBuildingId,
    sceneId: bestEntry.sceneId,
    sources: bestEntry.sources,
    isDirectionRequest,
  };
}
