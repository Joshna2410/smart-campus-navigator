import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VOICE_LANGUAGE_META, VoiceLanguage } from '../lib/voiceGuidance';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function mapRecognitionError(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission denied. Please allow mic access or type your destination.';
    case 'no-speech':
      return 'No speech detected. Try speaking a room number like "G-02" or "Central Library".';
    case 'audio-capture':
      return 'No microphone was found on this device.';
    case 'network':
      return 'Speech recognition requires a network connection in this browser.';
    default:
      return 'Could not capture voice input. Please try again or type your destination.';
  }
}

export interface VoiceInputState {
  supported: boolean;
  listening: boolean;
  transcript: string;
  error: string | null;
  start: (lang?: VoiceLanguage) => void;
  stop: () => void;
  reset: () => void;
}

/**
 * Lightweight browser Web Speech Recognition wrapper for speaking campus room
 * numbers, names, and natural commands (e.g. "Take me to Central Library").
 * Uses zero external APIs or keys and handles unsupported browsers gracefully.
 */
export function useVoiceInput(
  onFinalTranscript?: (text: string) => void
): VoiceInputState {
  const ctor = useMemo(() => getSpeechRecognitionCtor(), []);
  const supported = Boolean(ctor);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const callbackRef = useRef(onFinalTranscript);
  callbackRef.current = onFinalTranscript;

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore if already stopped
    }
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    setTranscript('');
    setError(null);
  }, []);

  const start = useCallback(
    (lang: VoiceLanguage = 'en') => {
      if (!ctor) {
        setError('Voice search is not supported in this browser. Please type your destination.');
        return;
      }
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }

      setError(null);
      setTranscript('');

      try {
        const rec = new ctor();
        rec.lang = VOICE_LANGUAGE_META[lang].bcp47;
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.continuous = false;

        rec.onstart = () => setListening(true);
        rec.onresult = (ev) => {
          let latest = '';
          let isFinal = false;
          for (let i = 0; i < ev.results.length; i++) {
            const res = ev.results[i];
            if (res[0]?.transcript) {
              latest += res[0].transcript;
            }
            if (res.isFinal) isFinal = true;
          }
          const clean = latest.trim();
          setTranscript(clean);
          if (isFinal && clean) {
            callbackRef.current?.(clean);
          }
        };
        rec.onerror = (ev) => {
          if (ev.error === 'aborted') {
            setListening(false);
            return;
          }
          setError(mapRecognitionError(ev.error));
          setListening(false);
        };
        rec.onend = () => {
          setListening(false);
        };

        recognitionRef.current = rec;
        rec.start();
      } catch {
        setListening(false);
        setError('Unable to start microphone. Please type your destination instead.');
      }
    },
    [ctor]
  );

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
    };
  }, []);

  return { supported, listening, transcript, error, start, stop, reset };
}
