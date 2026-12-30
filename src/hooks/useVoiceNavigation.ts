import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  VoiceGenderPreference,
  VoiceLanguage,
  buildSpokenInstruction,
  getAvailableVoices,
  isSpeechSynthesisSupported,
  loadSessionVoicePreferences,
  pauseSpeech,
  resumeSpeech,
  saveSessionVoicePreferences,
  speakInstruction,
  stopSpeech,
} from '../lib/voiceGuidance';
import { RouteResult } from '../types/campus';

export type VoiceNavStatus = 'idle' | 'playing' | 'paused' | 'completed';

export interface VoiceNavigationState {
  status: VoiceNavStatus;
  currentStepIndex: number;
  totalSteps: number;
  currentText: string;
  muted: boolean;
  speechSupported: boolean;
  speechError: string | null;
  language: VoiceLanguage;
  genderPreference: VoiceGenderPreference;
  rate: number;
  voices: SpeechSynthesisVoice[];
  selectedVoiceURI: string;
  isActive: boolean;
  setLanguage: (lang: VoiceLanguage) => void;
  setGenderPreference: (pref: VoiceGenderPreference) => void;
  setRate: (rate: number) => void;
  setSelectedVoiceURI: (uri: string) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  toggleMute: () => void;
  repeat: () => void;
  nextStep: () => void;
  prevStep: () => void;
  jumpToStep: (index: number) => void;
}

/**
 * Manages step-by-step guided voice navigation using the browser Speech Synthesis API
 * (English, Hindi, Telugu) with session-persisted language, voice, gender filter,
 * speed, and mute preferences. Avoids redundant repeats and gracefully falls back
 * to written guidance when speech is muted or unavailable.
 */
export function useVoiceNavigation(route: RouteResult | null): VoiceNavigationState {
  const speechSupported = useMemo(() => isSpeechSynthesisSupported(), []);
  const initialPrefs = useMemo(() => loadSessionVoicePreferences(), []);

  const [status, setStatus] = useState<VoiceNavStatus>('idle');
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [muted, setMuted] = useState(initialPrefs.muted);
  const [language, setLanguageState] = useState<VoiceLanguage>(initialPrefs.language);
  const [genderPreference, setGenderPreferenceState] = useState<VoiceGenderPreference>(
    initialPrefs.genderPreference
  );
  const [rate, setRateState] = useState<number>(initialPrefs.rate);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => getAvailableVoices());
  const [selectedVoiceURI, setSelectedVoiceURIState] = useState(initialPrefs.voiceURI);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const statusRef = useRef<VoiceNavStatus>(status);
  const mutedRef = useRef<boolean>(muted);
  const langRef = useRef<VoiceLanguage>(language);
  const genderRef = useRef<VoiceGenderPreference>(genderPreference);
  const rateRef = useRef<number>(rate);
  const voiceUriRef = useRef<string>(selectedVoiceURI);
  const routeRef = useRef<RouteResult | null>(route);
  const lastSpokenKeyRef = useRef<string>('');
  const sessionRef = useRef(0);

  statusRef.current = status;
  mutedRef.current = muted;
  langRef.current = language;
  genderRef.current = genderPreference;
  rateRef.current = rate;
  voiceUriRef.current = selectedVoiceURI;
  routeRef.current = route;

  useEffect(() => {
    saveSessionVoicePreferences({
      language,
      genderPreference,
      voiceURI: selectedVoiceURI,
      rate,
      muted,
    });
  }, [language, genderPreference, selectedVoiceURI, rate, muted]);

  useEffect(() => {
    if (!speechSupported) return;
    const syncVoices = () => setVoices(getAvailableVoices());
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, [speechSupported]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const routeKey = route?.found ? `${route.start.id}->${route.end.id}:${route.steps.length}` : '';

  useEffect(() => {
    sessionRef.current += 1;
    clearTimer();
    stopSpeech();
    lastSpokenKeyRef.current = '';
    setSpeechError(null);
    setStatus('idle');
    setCurrentStepIndex(0);
  }, [routeKey, clearTimer]);

  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      clearTimer();
      stopSpeech();
    };
  }, [clearTimer]);

  const totalSteps = route?.found ? route.steps.length : 0;

  const currentText = useMemo(() => {
    if (!route?.found || route.steps.length === 0) return '';
    const clampedIdx = Math.min(Math.max(0, currentStepIndex), route.steps.length - 1);
    return buildSpokenInstruction(route, route.steps[clampedIdx], language);
  }, [route, currentStepIndex, language]);

  const playStep = useCallback(
    (index: number, sessionId: number, forceRepeat = false) => {
      const r = routeRef.current;
      if (!r?.found || r.steps.length === 0) return;
      if (sessionRef.current !== sessionId) return;

      const clamped = Math.min(Math.max(0, index), r.steps.length - 1);
      setCurrentStepIndex(clamped);
      setStatus('playing');
      setSpeechError(null);
      clearTimer();

      const lang = langRef.current;
      const text = buildSpokenInstruction(r, r.steps[clamped], lang);
      const stepKey = `${sessionId}:${lang}:${clamped}:${text}`;
      const isLast = clamped >= r.steps.length - 1;

      const advance = () => {
        if (sessionRef.current !== sessionId || statusRef.current !== 'playing') return;
        if (isLast) {
          setStatus('completed');
          return;
        }
        timerRef.current = window.setTimeout(() => {
          playStep(clamped + 1, sessionId);
        }, 700);
      };

      if (!forceRepeat && lastSpokenKeyRef.current === stepKey) {
        timerRef.current = window.setTimeout(advance, 2200);
        return;
      }
      lastSpokenKeyRef.current = stepKey;

      if (speechSupported && !mutedRef.current) {
        const started = speakInstruction(text, {
          lang,
          rate: rateRef.current,
          voiceURI: voiceUriRef.current || undefined,
          genderPreference: genderRef.current,
          onEnd: advance,
          onError: (reason) => {
            if (sessionRef.current !== sessionId || statusRef.current !== 'playing') return;
            if (reason && reason !== 'canceled' && reason !== 'interrupted') {
              setSpeechError('Voice playback unavailable — continuing with on-screen instructions.');
            }
            timerRef.current = window.setTimeout(advance, 2600);
          },
        });
        if (!started) {
          timerRef.current = window.setTimeout(advance, 2800);
        }
      } else {
        timerRef.current = window.setTimeout(advance, 3200);
      }
    },
    [clearTimer, speechSupported]
  );

  const start = useCallback(() => {
    if (!route?.found || route.steps.length === 0) return;
    sessionRef.current += 1;
    clearTimer();
    stopSpeech();
    lastSpokenKeyRef.current = '';
    statusRef.current = 'playing';
    playStep(0, sessionRef.current, true);
  }, [route, clearTimer, playStep]);

  const pause = useCallback(() => {
    if (statusRef.current !== 'playing') return;
    clearTimer();
    setStatus('paused');
    statusRef.current = 'paused';
    pauseSpeech();
  }, [clearTimer]);

  const resume = useCallback(() => {
    if (!route?.found || statusRef.current !== 'paused') return;
    setStatus('playing');
    statusRef.current = 'playing';

    if (speechSupported && !mutedRef.current && window.speechSynthesis.paused) {
      resumeSpeech();
    } else {
      sessionRef.current += 1;
      playStep(currentStepIndex, sessionRef.current, true);
    }
  }, [route, speechSupported, currentStepIndex, playStep]);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    clearTimer();
    stopSpeech();
    lastSpokenKeyRef.current = '';
    setStatus('idle');
    statusRef.current = 'idle';
    setCurrentStepIndex(0);
  }, [clearTimer]);

  const repeat = useCallback(() => {
    if (!route?.found || route.steps.length === 0) return;
    sessionRef.current += 1;
    clearTimer();
    stopSpeech();
    statusRef.current = 'playing';
    playStep(currentStepIndex, sessionRef.current, true);
  }, [route, clearTimer, currentStepIndex, playStep]);

  const setLanguage = useCallback(
    (nextLang: VoiceLanguage) => {
      setLanguageState(nextLang);
      langRef.current = nextLang;
      setSelectedVoiceURIState('');
      voiceUriRef.current = '';
      if (statusRef.current === 'playing' && routeRef.current?.found) {
        sessionRef.current += 1;
        playStep(currentStepIndex, sessionRef.current, true);
      }
    },
    [currentStepIndex, playStep]
  );

  const setGenderPreference = useCallback(
    (pref: VoiceGenderPreference) => {
      setGenderPreferenceState(pref);
      genderRef.current = pref;
      setSelectedVoiceURIState('');
      voiceUriRef.current = '';
      if (statusRef.current === 'playing' && routeRef.current?.found) {
        sessionRef.current += 1;
        playStep(currentStepIndex, sessionRef.current, true);
      }
    },
    [currentStepIndex, playStep]
  );

  const setRate = useCallback((nextRate: number) => {
    setRateState(nextRate);
    rateRef.current = nextRate;
  }, []);

  const setSelectedVoiceURI = useCallback((uri: string) => {
    setSelectedVoiceURIState(uri);
    voiceUriRef.current = uri;
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      if (next) {
        stopSpeech();
        if (statusRef.current === 'playing' && routeRef.current?.found) {
          sessionRef.current += 1;
          const sid = sessionRef.current;
          const idx = currentStepIndex;
          clearTimer();
          timerRef.current = window.setTimeout(() => {
            if (sessionRef.current !== sid || statusRef.current !== 'playing') return;
            if (idx < routeRef.current!.steps.length - 1) {
              playStep(idx + 1, sid);
            } else {
              setStatus('completed');
            }
          }, 2600);
        }
      } else if (statusRef.current === 'playing' && routeRef.current?.found) {
        sessionRef.current += 1;
        playStep(currentStepIndex, sessionRef.current, true);
      }
      return next;
    });
  }, [clearTimer, currentStepIndex, playStep]);

  const jumpToStep = useCallback(
    (index: number) => {
      if (!route?.found || route.steps.length === 0) return;
      const clamped = Math.min(Math.max(0, index), route.steps.length - 1);
      sessionRef.current += 1;
      clearTimer();
      stopSpeech();
      statusRef.current = 'playing';
      playStep(clamped, sessionRef.current, true);
    },
    [route, clearTimer, playStep]
  );

  const nextStep = useCallback(() => {
    if (!route?.found) return;
    if (currentStepIndex < route.steps.length - 1) {
      jumpToStep(currentStepIndex + 1);
    }
  }, [route, currentStepIndex, jumpToStep]);

  const prevStep = useCallback(() => {
    if (!route?.found) return;
    if (currentStepIndex > 0) {
      jumpToStep(currentStepIndex - 1);
    }
  }, [route, currentStepIndex, jumpToStep]);

  return {
    status,
    currentStepIndex,
    totalSteps,
    currentText,
    muted,
    speechSupported,
    speechError,
    language,
    genderPreference,
    rate,
    voices,
    selectedVoiceURI,
    isActive: status === 'playing' || status === 'paused',
    setLanguage,
    setGenderPreference,
    setRate,
    setSelectedVoiceURI,
    start,
    pause,
    resume,
    stop,
    toggleMute,
    repeat,
    nextStep,
    prevStep,
    jumpToStep,
  };
}
