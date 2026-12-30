import { formatDistance } from './pathfinding';
import { RouteResult, RouteStep } from '../types/campus';

export type VoiceLanguage = 'en' | 'hi' | 'te';
export type VoiceGenderPreference = 'any' | 'female' | 'male';

export interface VoicePreferences {
  language: VoiceLanguage;
  genderPreference: VoiceGenderPreference;
  voiceURI: string;
  rate: number;
  muted: boolean;
}

const VOICE_PREFS_STORAGE_KEY = 'viit_voice_prefs_v1';

export const DEFAULT_VOICE_PREFERENCES: VoicePreferences = {
  language: 'en',
  genderPreference: 'any',
  voiceURI: '',
  rate: 1.0,
  muted: false,
};

export const VOICE_LANGUAGE_META: Record<
  VoiceLanguage,
  { code: VoiceLanguage; label: string; nativeLabel: string; bcp47: string; prefix: string }
> = {
  en: { code: 'en', label: 'English', nativeLabel: 'English', bcp47: 'en-US', prefix: 'en' },
  hi: { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', bcp47: 'hi-IN', prefix: 'hi' },
  te: { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', bcp47: 'te-IN', prefix: 'te' },
};

export const VOICE_SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;

export function loadSessionVoicePreferences(): VoicePreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_VOICE_PREFERENCES };
  try {
    const raw = window.sessionStorage.getItem(VOICE_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VOICE_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<VoicePreferences>;
    const language: VoiceLanguage =
      parsed.language === 'hi' || parsed.language === 'te' ? parsed.language : 'en';
    const genderPreference: VoiceGenderPreference =
      parsed.genderPreference === 'female' || parsed.genderPreference === 'male'
        ? parsed.genderPreference
        : 'any';
    const rate =
      typeof parsed.rate === 'number' && parsed.rate >= 0.5 && parsed.rate <= 2
        ? parsed.rate
        : 1.0;
    return {
      language,
      genderPreference,
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
      rate,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_VOICE_PREFERENCES };
  }
}

export function saveSessionVoicePreferences(prefs: VoicePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(VOICE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

/** Safely checks whether the browser supports the Web Speech Synthesis API */
export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

/** Returns available browser SpeechSynthesis voices (empty array if unsupported) */
export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  try {
    return window.speechSynthesis.getVoices() ?? [];
  } catch {
    return [];
  }
}

const FEMALE_NAME_HINTS =
  /\b(female|woman|zira|hazel|susan|samantha|victoria|karen|moira|tessa|fiona|veena|lekha|kalpana|heera|shruti|swara|neerja|aria|jenny|sonia|libby|natasha|ava|emma|allison|mei|kyoko)\b/i;
const MALE_NAME_HINTS =
  /\b(male|man|david|mark|george|daniel|oliver|rishi|ravi|prabhat|madhur|mohan|guy|ryan|william|alex|fred|tom|james|lee|arjun)\b/i;

/**
 * Best-effort gender hint from dynamic browser voice metadata.
 * Browsers do not expose a standard gender field, so returns `'unknown'` honestly
 * when no hint is present (never hardcodes required browser voice names).
 */
export function inferVoiceGenderHint(voice: SpeechSynthesisVoice): 'female' | 'male' | 'unknown' {
  const name = voice.name ?? '';
  if (FEMALE_NAME_HINTS.test(name)) return 'female';
  if (MALE_NAME_HINTS.test(name)) return 'male';
  return 'unknown';
}

/** Filters dynamically discovered voices by language prefix and optional gender preference */
export function filterVoicesForPreferences(
  voices: SpeechSynthesisVoice[],
  lang: VoiceLanguage,
  genderPreference: VoiceGenderPreference = 'any'
): { voices: SpeechSynthesisVoice[]; hasExactLanguageVoice: boolean; genderFallbackUsed: boolean } {
  if (voices.length === 0) {
    return { voices: [], hasExactLanguageVoice: false, genderFallbackUsed: false };
  }
  const prefix = VOICE_LANGUAGE_META[lang].prefix;
  const langMatches = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const pool = langMatches.length > 0 ? langMatches : voices;

  if (genderPreference === 'any') {
    return {
      voices: pool,
      hasExactLanguageVoice: langMatches.length > 0,
      genderFallbackUsed: false,
    };
  }

  const genderMatches = pool.filter((v) => inferVoiceGenderHint(v) === genderPreference);
  if (genderMatches.length > 0) {
    return {
      voices: genderMatches,
      hasExactLanguageVoice: langMatches.length > 0,
      genderFallbackUsed: false,
    };
  }

  // Fallback honestly to all voices for the language if browser exposes no matching gender
  return {
    voices: pool,
    hasExactLanguageVoice: langMatches.length > 0,
    genderFallbackUsed: true,
  };
}

/** Selects the best matching voice for language + gender preference (respecting user choice when available) */
export function resolveVoiceForLanguage(
  voices: SpeechSynthesisVoice[],
  lang: VoiceLanguage,
  preferredVoiceURI?: string,
  genderPreference: VoiceGenderPreference = 'any'
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  if (preferredVoiceURI) {
    const exact = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (exact) return exact;
  }
  const meta = VOICE_LANGUAGE_META[lang];
  const filtered = filterVoicesForPreferences(voices, lang, genderPreference).voices;
  return (
    filtered.find((v) => v.lang.toLowerCase() === meta.bcp47.toLowerCase()) ??
    filtered.find((v) => v.lang.toLowerCase().startsWith(meta.prefix)) ??
    filtered.find((v) => v.default) ??
    filtered[0] ??
    null
  );
}

function floorOrdinalWord(floor: number, lang: VoiceLanguage): string {
  if (lang === 'hi') {
    return ({ 1: 'पहली', 2: 'दूसरी', 3: 'तीसरी', 4: 'चौथी' } as Record<number, string>)[floor] ?? `${floor}वीं`;
  }
  if (lang === 'te') {
    return ({ 1: 'మొదటి', 2: 'రెండవ', 3: 'మూడవ', 4: 'నాల్గవ' } as Record<number, string>)[floor] ?? `${floor}వ`;
  }
  return ({ 1: 'first', 2: 'second', 3: 'third', 4: 'fourth' } as Record<number, string>)[floor] ?? `${floor}th`;
}

/**
 * Exact localized arrival announcements (including required G Foyer phrases).
 */
export function getArrivalAnnouncement(
  destinationName: string,
  destinationId: string,
  lang: VoiceLanguage
): string {
  if (destinationId === 'g-foyer') {
    if (lang === 'hi') return 'आप जी फोयर पहुँच गए हैं।';
    if (lang === 'te') return 'మీరు జి ఫోయర్‌కు చేరుకున్నారు.';
    return 'You have arrived at G Foyer.';
  }

  if (lang === 'hi') return `आप अपने गंतव्य ${destinationName} पहुँच गए हैं।`;
  if (lang === 'te') return `మీరు మీ గమ్యస్థానం ${destinationName} కు చేరుకున్నారు.`;
  return `You have arrived at ${destinationName}.`;
}

/** Natural localized prompt asking the user to confirm physical arrival */
export function getArrivalPendingPrompt(destinationName: string, lang: VoiceLanguage): string {
  if (lang === 'hi') {
    return `अंतिम चरण: जब आप ${destinationName} पहुँच जाएँ, तो नीचे "पहुँच की पुष्टि करें" दबाएँ।`;
  }
  if (lang === 'te') {
    return `చివరి దశ: మీరు ${destinationName} చేరుకున్నప్పుడు, కింద "చేరుకున్నాను" అని నిర్ధారించండి.`;
  }
  return `Final step: When you reach ${destinationName}, tap Confirm Arrival below to hear the arrival confirmation.`;
}

/** Natural welcome message when navigation begins */
export function getWelcomeAnnouncement(
  startName: string,
  endName: string,
  distanceMeters: number | null,
  estimatedMinutes: number | null,
  lang: VoiceLanguage
): string {
  const distText = distanceMeters ? formatDistance(distanceMeters) : '';
  const minText = estimatedMinutes ? `${estimatedMinutes}` : '';

  if (lang === 'hi') {
    return distText && minText
      ? `विग्नन स्मार्ट कैंपस नेविगेटर में आपका स्वागत है। ${startName} से ${endName} की ओर चलना शुरू करें। अनुमानित दूरी ${distText}, लगभग ${minText} मिनट।`
      : `विग्नन स्मार्ट कैंपस नेविगेटर में आपका स्वागत है। ${startName} से ${endName} की ओर चलना शुरू करें।`;
  }
  if (lang === 'te') {
    return distText && minText
      ? `విజ్ఞాన్ స్మార్ట్ క్యాంపస్ నేవిగేటర్‌కు స్వాగతం. ${startName} నుండి ${endName} వైపు నడవడం ప్రారంభించండి. సుమారు దూరం ${distText}, దాదాపు ${minText} నిమిషాలు.`
      : `విజ్ఞాన్ స్మార్ట్ క్యాంపస్ నేవిగేటర్‌కు స్వాగతం. ${startName} నుండి ${endName} వైపు నడవడం ప్రారంభించండి.`;
  }
  return distText && minText
    ? `Welcome to VIIT Smart Campus Navigator. Start walking from ${startName} towards ${endName}. Estimated distance is ${distText}, about ${minText} ${estimatedMinutes === 1 ? 'minute' : 'minutes'}.`
    : `Welcome to VIIT Smart Campus Navigator. Start walking from ${startName} towards ${endName}.`;
}

/** Building entrance transition announcement (outdoor -> indoor) */
export function getEntranceTransitionAnnouncement(
  buildingName: string,
  targetFloor: number,
  lang: VoiceLanguage
): string {
  const ord = floorOrdinalWord(targetFloor, lang);
  if (lang === 'hi') {
    return `आप ${buildingName} के प्रवेश द्वार पर पहुँच गए हैं। अब ${ord} मंज़िल के लिए इंडोर नेविगेशन शुरू हो रहा है।`;
  }
  if (lang === 'te') {
    return `మీరు ${buildingName} ప్రవేశ ద్వారం వద్దకు చేరుకున్నారు. ఇప్పుడు ${ord} అంతస్తు కోసం ఇండోర్ మార్గదర్శకం ప్రారంభమవుతుంది.`;
  }
  return `You have reached the ${buildingName} entrance. Switching now to indoor guidance for the ${ord} floor.`;
}

/**
 * Natural floor change announcement (lift vs stairs), optionally referencing the final room.
 * Example (Central Library G-02):
 * - EN: "Take the lift to the second floor. The Central Library is room G-02."
 * - HI: "लिफ्ट से दूसरी मंज़िल पर जाएँ। सेंट्रल लाइब्रेरी कमरा G-02 है।"
 * - TE: "లిఫ్ట్‌లో రెండవ అంతస్తుకు వెళ్లండి. సెంట్రల్ లైబ్రరీ గది G-02."
 */
export function getFloorChangeAnnouncement(
  kind: 'lift' | 'stairs',
  _fromFloor: number,
  toFloor: number,
  lang: VoiceLanguage,
  room?: { code: string; name: string }
): string {
  const ord = floorOrdinalWord(toFloor, lang);
  const includesFinalRoom = Boolean(room);
  const cleanRoomName = room
    ? room.name.replace(new RegExp(`\\s*\\(${room.code.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\)\\s*$`, 'i'), '').trim()
    : '';

  if (lang === 'hi') {
    const base =
      kind === 'lift'
        ? `लिफ्ट से ${ord} मंज़िल पर जाएँ।`
        : `सीढ़ियों से ${ord} मंज़िल पर जाएँ।`;
    return includesFinalRoom && room
      ? `${base} ${cleanRoomName} कमरा ${room.code} है।`
      : base;
  }
  if (lang === 'te') {
    const base =
      kind === 'lift'
        ? `లిఫ్ట్‌లో ${ord} అంతస్తుకు వెళ్లండి.`
        : `మెట్ల ద్వారా ${ord} అంతస్తుకు వెళ్లండి.`;
    return includesFinalRoom && room
      ? `${base} ${cleanRoomName} గది ${room.code}.`
      : base;
  }
  const base =
    kind === 'lift'
      ? `Take the lift to the ${ord} floor.`
      : `Take the stairs to the ${ord} floor.`;
  return includesFinalRoom && room
    ? `${base} The ${cleanRoomName} is room ${room.code}.`
    : base;
}

/**
 * Converts an outdoor route step into a clear, natural spoken navigation instruction
 * in English, Hindi, or Telugu.
 */
export function buildSpokenInstruction(
  route: RouteResult,
  step: RouteStep,
  lang: VoiceLanguage = 'en'
): string {
  if (step.maneuver === 'start') {
    return getWelcomeAnnouncement(
      route.start.name,
      route.end.name,
      route.totalDistanceMeters,
      route.estimatedMinutes,
      lang
    );
  }

  if (step.maneuver === 'arrive') {
    return getArrivalAnnouncement(route.end.name, route.end.id, lang);
  }

  const dist = step.distanceMeters;
  const clean = step.instruction.replace(/\s+/g, ' ').trim();
  const isFinalLeg = step.index === route.steps.length - 2;

  if (lang === 'hi') {
    return isFinalLeg
      ? `${route.end.name} पहुँचने के लिए लगभग ${dist} मीटर आगे बढ़ें।`
      : `${clean} — लगभग ${dist} मीटर चलें।`;
  }
  if (lang === 'te') {
    return isFinalLeg
      ? `${route.end.name} చేరుకోవడానికి సుమారు ${dist} మీటర్లు నడవండి.`
      : `${clean} — సుమారు ${dist} మీటర్లు నడవండి.`;
  }

  const distPhrase = dist > 0 ? ` for ${dist} meters` : '';
  return isFinalLeg
    ? `${clean}${distPhrase} to reach ${route.end.name}.`
    : `${clean}${distPhrase}.`;
}

export interface SpeakOptions {
  lang?: VoiceLanguage;
  rate?: number;
  pitch?: number;
  voiceURI?: string;
  genderPreference?: VoiceGenderPreference;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason?: string) => void;
}

export function speakInstruction(text: string, options: SpeakOptions = {}): boolean {
  if (!isSpeechSynthesisSupported()) {
    options.onError?.('Speech synthesis is not supported in this browser.');
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const lang = options.lang ?? 'en';
    const meta = VOICE_LANGUAGE_META[lang];
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = meta.bcp47;
    utterance.rate = Math.min(2, Math.max(0.5, options.rate ?? 1.0));
    utterance.pitch = options.pitch ?? 1.0;

    const voices = getAvailableVoices();
    const matched = resolveVoiceForLanguage(
      voices,
      lang,
      options.voiceURI,
      options.genderPreference ?? 'any'
    );
    if (matched) {
      utterance.voice = matched;
    }

    if (options.onStart) utterance.onstart = options.onStart;
    if (options.onEnd) utterance.onend = options.onEnd;
    utterance.onerror = (ev) => {
      options.onError?.(ev.error || 'Speech playback failed');
    };

    synth.speak(utterance);
    return true;
  } catch (err) {
    options.onError?.(err instanceof Error ? err.message : 'Unable to start speech playback.');
    return false;
  }
}

export function pauseSpeech(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
    }
  } catch {
    // ignore browser speech errors
  }
}

export function resumeSpeech(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // ignore browser speech errors
  }
}

export function stopSpeech(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore browser speech errors
  }
}
