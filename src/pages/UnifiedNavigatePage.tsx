import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Layers,
  Map as MapIcon,
  Navigation,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CampusMap } from '../components/CampusMap';
import { IndoorFloorPlanViewer } from '../components/IndoorFloorPlanViewer';
import { UseMyLocationPanel } from '../components/UseMyLocationPanel';
import { useCampusData } from '../context/CampusDataContext';
import { useLiveOutdoorPosition } from '../hooks/useLiveOutdoorPosition';
import {
  ACADEMIC_BLOCK_BUILDING_ID,
  DEFAULT_INDOOR_START_ID,
  FloorNumber,
  INDOOR_HOTSPOTS,
  getIndoorHotspotById,
} from '../data/academicBlockFloorPlans';
import { formatDistance } from '../lib/pathfinding';
import { buildUnifiedJourney } from '../lib/unifiedNavigation';
import {
  VOICE_LANGUAGE_META,
  VOICE_SPEED_OPTIONS,
  VoiceGenderPreference,
  VoiceLanguage,
  filterVoicesForPreferences,
  getAvailableVoices,
  inferVoiceGenderHint,
  isSpeechSynthesisSupported,
  loadSessionVoicePreferences,
  pauseSpeech,
  resumeSpeech,
  saveSessionVoicePreferences,
  speakInstruction,
  stopSpeech,
} from '../lib/voiceGuidance';

export const UnifiedNavigatePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { buildings } = useCampusData();

  const fromParam = searchParams.get('from') || 'hst-s';
  const roomParam = searchParams.get('room') || searchParams.get('to') || 'f2-g02';
  const liftParam = searchParams.get('lift') === '1';

  const [startBuildingId, setStartBuildingId] = useState(fromParam);
  const [targetRoomId, setTargetRoomId] = useState(roomParam);
  const [liftOnly, setLiftOnly] = useState(liftParam);
  const [stepIdx, setStepIdx] = useState(0);
  const [recalcKey, setRecalcKey] = useState(0);
  const [arrivalConfirmed, setArrivalConfirmed] = useState(false);

  // Voice assistant state (uses existing voiceGuidance.ts + session preferences)
  const speechSupported = useMemo(() => isSpeechSynthesisSupported(), []);
  const initialPrefs = useMemo(() => loadSessionVoicePreferences(), []);

  const [status, setStatus] = useState<'idle' | 'playing' | 'paused' | 'awaiting-arrival' | 'completed'>('idle');
  const [muted, setMuted] = useState(initialPrefs.muted);
  const [language, setLanguageState] = useState<VoiceLanguage>(initialPrefs.language);
  const [genderPreference, setGenderPreferenceState] = useState<VoiceGenderPreference>(
    initialPrefs.genderPreference
  );
  const [rate, setRate] = useState(initialPrefs.rate);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => getAvailableVoices());
  const [selectedVoiceURI, setSelectedVoiceURI] = useState(initialPrefs.voiceURI);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const sessionRef = useRef(0);
  const lastSpokenRef = useRef('');
  const statusRef = useRef(status);
  const mutedRef = useRef(muted);
  const langRef = useRef(language);
  const genderRef = useRef(genderPreference);
  const rateRef = useRef(rate);
  const voiceUriRef = useRef(selectedVoiceURI);

  statusRef.current = status;
  mutedRef.current = muted;
  langRef.current = language;
  genderRef.current = genderPreference;
  rateRef.current = rate;
  voiceUriRef.current = selectedVoiceURI;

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
    const sync = () => setVoices(getAvailableVoices());
    sync();
    window.speechSynthesis.addEventListener?.('voiceschanged', sync);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', sync);
  }, [speechSupported]);

  useEffect(() => {
    if (fromParam !== startBuildingId) setStartBuildingId(fromParam);
    if (roomParam !== targetRoomId) setTargetRoomId(roomParam);
    setLiftOnly(liftParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromParam, roomParam, liftParam]);

  const startBuilding = useMemo(
    () => buildings.find((b) => b.id === startBuildingId) ?? buildings[0],
    [buildings, startBuildingId]
  );
  const mainBlock = useMemo(
    () => buildings.find((b) => b.id === ACADEMIC_BLOCK_BUILDING_ID) ?? buildings[0],
    [buildings]
  );
  const targetRoom = useMemo(
    () => getIndoorHotspotById(targetRoomId) ?? getIndoorHotspotById('f2-g02')!,
    [targetRoomId]
  );

  const journey = useMemo(
    () => buildUnifiedJourney(startBuilding, mainBlock, targetRoom, { liftOnly }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [startBuilding, mainBlock, targetRoom, liftOnly, recalcKey]
  );

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    sessionRef.current += 1;
    clearTimer();
    stopSpeech();
    lastSpokenRef.current = '';
    setStatus('idle');
    setStepIdx(0);
    setArrivalConfirmed(false);
    setSpeechError(null);
  }, [startBuildingId, targetRoomId, liftOnly, recalcKey, clearTimer]);

  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      clearTimer();
      stopSpeech();
    };
  }, [clearTimer]);

  const currentStep = journey.steps[Math.min(Math.max(0, stepIdx), Math.max(0, journey.steps.length - 1))];
  const nextStep = stepIdx + 1 < journey.steps.length ? journey.steps[stepIdx + 1] : null;
  const activeSpokenText = currentStep
    ? currentStep.requiresArrivalConfirm && !arrivalConfirmed && currentStep.pendingPromptByLang
      ? currentStep.pendingPromptByLang(language)
      : currentStep.spokenByLang(language)
    : '';
  const showIndoor = !currentStep || currentStep.phase !== 'outdoor';
  const activeFloor: FloorNumber = currentStep?.targetFloor ?? currentStep?.floor ?? targetRoom.floor;

  // Activates watchPosition() ONLY while active outdoor navigation is running
  const liveGps = useLiveOutdoorPosition({
    active: Boolean(journey.ok && !journey.alreadyInside && !showIndoor && status === 'playing'),
    buildings,
    routeCoordinates: journey.outdoorRoute?.coordinates ?? [],
    goalCoordinates: [mainBlock.latitude, mainBlock.longitude],
    goalRadiusMeters: 30,
  });
  const progressPct =
    journey.steps.length > 1
      ? Math.round(((stepIdx + 1) / journey.steps.length) * 100)
      : 100;

  const voicePool = useMemo(
    () => filterVoicesForPreferences(voices, language, genderPreference),
    [voices, language, genderPreference]
  );

  const playStep = useCallback(
    (index: number, sid: number, options?: { force?: boolean; confirmedArrival?: boolean }) => {
      if (!journey.ok || journey.steps.length === 0) return;
      if (sessionRef.current !== sid) return;

      const clamped = Math.min(Math.max(0, index), journey.steps.length - 1);
      const step = journey.steps[clamped];
      const isArrivalGate = Boolean(step.requiresArrivalConfirm && !options?.confirmedArrival);
      const text = isArrivalGate && step.pendingPromptByLang
        ? step.pendingPromptByLang(langRef.current)
        : step.spokenByLang(langRef.current);
      const key = `${sid}:${langRef.current}:${genderRef.current}:${clamped}:${isArrivalGate ? 'gate' : 'live'}:${text}`;
      const isLast = clamped >= journey.steps.length - 1;

      setStepIdx(clamped);
      setSpeechError(null);
      clearTimer();

      if (isArrivalGate) {
        setStatus('awaiting-arrival');
        statusRef.current = 'awaiting-arrival';
        if (speechSupported && !mutedRef.current) {
          speakInstruction(text, {
            lang: langRef.current,
            rate: rateRef.current,
            voiceURI: voiceUriRef.current || undefined,
            genderPreference: genderRef.current,
          });
        }
        return;
      }

      setStatus('playing');
      statusRef.current = 'playing';

      const advance = () => {
        if (sessionRef.current !== sid || statusRef.current !== 'playing') return;
        if (isLast) {
          setStatus('completed');
          statusRef.current = 'completed';
          return;
        }
        timerRef.current = window.setTimeout(() => playStep(clamped + 1, sid), 850);
      };

      if (!options?.force && lastSpokenRef.current === key) {
        timerRef.current = window.setTimeout(advance, 2200);
        return;
      }
      lastSpokenRef.current = key;

      if (speechSupported && !mutedRef.current) {
        const ok = speakInstruction(text, {
          lang: langRef.current,
          rate: rateRef.current,
          voiceURI: voiceUriRef.current || undefined,
          genderPreference: genderRef.current,
          onEnd: advance,
          onError: (reason) => {
            if (sessionRef.current !== sid || statusRef.current !== 'playing') return;
            if (reason && reason !== 'canceled' && reason !== 'interrupted') {
              setSpeechError('Voice playback unavailable — following on-screen guidance.');
            }
            timerRef.current = window.setTimeout(advance, 2600);
          },
        });
        if (!ok) timerRef.current = window.setTimeout(advance, 2800);
      } else {
        timerRef.current = window.setTimeout(advance, 3200);
      }
    },
    [journey, clearTimer, speechSupported]
  );

  const handleStart = () => {
    setArrivalConfirmed(false);
    sessionRef.current += 1;
    clearTimer();
    stopSpeech();
    lastSpokenRef.current = '';
    playStep(0, sessionRef.current, { force: true });
  };

  const handleConfirmArrival = () => {
    if (!journey.ok || journey.steps.length === 0) return;
    setArrivalConfirmed(true);
    sessionRef.current += 1;
    clearTimer();
    stopSpeech();
    lastSpokenRef.current = '';
    playStep(journey.steps.length - 1, sessionRef.current, {
      force: true,
      confirmedArrival: true,
    });
  };

  const handlePause = () => {
    clearTimer();
    setStatus('paused');
    statusRef.current = 'paused';
    pauseSpeech();
  };

  const handleResume = () => {
    if (speechSupported && !mutedRef.current && window.speechSynthesis.paused) {
      setStatus('playing');
      statusRef.current = 'playing';
      resumeSpeech();
    } else {
      sessionRef.current += 1;
      playStep(stepIdx, sessionRef.current, {
        force: true,
        confirmedArrival: arrivalConfirmed,
      });
    }
  };

  const handleRepeat = () => {
    sessionRef.current += 1;
    clearTimer();
    stopSpeech();
    playStep(stepIdx, sessionRef.current, {
      force: true,
      confirmedArrival: arrivalConfirmed,
    });
  };

  const handleCancel = () => {
    sessionRef.current += 1;
    clearTimer();
    stopSpeech();
    setStatus('idle');
    navigate('/map');
  };

  const handleJump = (i: number) => {
    sessionRef.current += 1;
    clearTimer();
    stopSpeech();
    const isFinal = i === journey.steps.length - 1;
    playStep(i, sessionRef.current, {
      force: true,
      confirmedArrival: isFinal ? arrivalConfirmed : false,
    });
  };

  const handleLangChange = (nextLang: VoiceLanguage) => {
    setLanguageState(nextLang);
    langRef.current = nextLang;
    setSelectedVoiceURI('');
    voiceUriRef.current = '';
    if (statusRef.current === 'playing') {
      sessionRef.current += 1;
      playStep(stepIdx, sessionRef.current, { force: true, confirmedArrival: arrivalConfirmed });
    }
  };

  const handleGenderChange = (pref: VoiceGenderPreference) => {
    setGenderPreferenceState(pref);
    genderRef.current = pref;
    setSelectedVoiceURI('');
    voiceUriRef.current = '';
    if (statusRef.current === 'playing') {
      sessionRef.current += 1;
      playStep(stepIdx, sessionRef.current, { force: true, confirmedArrival: arrivalConfirmed });
    }
  };

  const updateUrlParams = (nextFrom: string, nextRoom: string, nextLift: boolean) => {
    setSearchParams({
      from: nextFrom,
      room: nextRoom,
      ...(nextLift ? { lift: '1' } : {}),
    });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-12">
      {/* Top Unified Navigation Header */}
      <section className="bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white py-5 px-4 sm:px-6 border-b border-white/10">
        <div className="mx-auto max-w-7xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors"
                aria-label="Go back"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 border border-cyan-400/35 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                    Unified Outdoor → Indoor Guide
                  </span>
                  <span className="rounded-full bg-indigo-500/25 border border-indigo-300/35 px-2 py-0.5 text-[10px] font-bold text-indigo-100">
                    Floor {targetRoom.floor} · {targetRoom.wing}
                  </span>
                </div>
                <h1 className="mt-1 font-display text-lg sm:text-2xl font-bold leading-tight truncate">
                  {targetRoom.code} — {targetRoom.name}
                </h1>
                <p className="text-xs text-slate-300 mt-0.5">
                  From <strong>{startBuilding.name}</strong> to <strong>{targetRoom.code}</strong>
                  {journey.outdoorDistanceMeters > 0 &&
                    ` · ${formatDistance(journey.outdoorDistanceMeters)} outdoor walk (~${journey.outdoorMinutes} min)`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRecalcKey((k) => k + 1)}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-2 text-xs font-bold text-white transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5 text-cyan-300" />
                Recalculate
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 px-3 py-2 text-xs font-bold text-white transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
            </div>
          </div>

          <UseMyLocationPanel
            buildings={buildings}
            currentStartId={startBuildingId}
            onSelectStart={(id) => {
              setStartBuildingId(id);
              updateUrlParams(id, targetRoomId, liftOnly);
            }}
            tone="dark"
          />

          {/* Start / Destination Selectors + Lift Only */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
            <div className="md:col-span-5">
              <label htmlFor="uni-start" className="sr-only">Starting campus location</label>
              <select
                id="uni-start"
                value={startBuildingId}
                onChange={(e) => {
                  const id = e.target.value;
                  setStartBuildingId(id);
                  updateUrlParams(id, targetRoomId, liftOnly);
                }}
                className="w-full min-h-[42px] rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs font-medium text-white focus:outline-none focus:border-emerald-400 [&>option]:text-slate-900"
              >
                {[...buildings]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      Start: {b.name}{!b.entryNodeId ? ' (Path Pending)' : ''}
                    </option>
                  ))}
              </select>
            </div>
            <div className="md:col-span-5">
              <label htmlFor="uni-room" className="sr-only">Destination indoor room</label>
              <select
                id="uni-room"
                value={targetRoomId}
                onChange={(e) => {
                  const id = e.target.value;
                  setTargetRoomId(id);
                  updateUrlParams(startBuildingId, id, liftOnly);
                }}
                className="w-full min-h-[42px] rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs font-medium text-white focus:outline-none focus:border-cyan-400 [&>option]:text-slate-900"
              >
                {[...INDOOR_HOTSPOTS]
                  .sort((a, b) => (a.floor !== b.floor ? a.floor - b.floor : a.code.localeCompare(b.code)))
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      Dest F{r.floor}: {r.code} — {r.name}
                    </option>
                  ))}
              </select>
            </div>
            <label className="md:col-span-2 flex items-center justify-center gap-2 min-h-[42px] rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-semibold text-cyan-200 cursor-pointer">
              <input
                type="checkbox"
                checked={liftOnly}
                onChange={(e) => {
                  const next = e.target.checked;
                  setLiftOnly(next);
                  updateUrlParams(startBuildingId, targetRoomId, next);
                }}
                className="accent-cyan-400"
              />
              Lift only
            </label>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-5 space-y-5">
        {!journey.ok ? (
          <div role="alert" className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="font-bold">Unified route unavailable</p>
              <p className="text-xs leading-relaxed">{journey.error}</p>
              <Link
                to="/map"
                className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 text-white px-3.5 py-2 text-xs font-bold"
              >
                <MapIcon className="h-3.5 w-3.5" />
                Return to Campus Map
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Live Stats Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-white border border-slate-200 p-3 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Current Location</p>
                <p className="mt-0.5 text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {currentStep?.phase === 'outdoor'
                    ? startBuilding.name
                    : `Main Block · Floor ${activeFloor}`}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-3 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Distance Remaining</p>
                <p className="mt-0.5 text-xs sm:text-sm font-bold text-brand-blue truncate">
                  {currentStep?.phase === 'outdoor' && typeof currentStep.outdoorRemainingMeters === 'number'
                    ? `${formatDistance(currentStep.outdoorRemainingMeters)} outdoor`
                    : 'Inside Main Block'}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-3 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Current → Dest Floor</p>
                <p className="mt-0.5 text-xs sm:text-sm font-bold text-indigo-800 truncate">
                  {showIndoor ? `Floor ${activeFloor}` : 'Ground / Outdoor'} → Floor {targetRoom.floor}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-3 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Progress</p>
                <p className="mt-0.5 text-xs sm:text-sm font-bold text-emerald-700 truncate">
                  Step {stepIdx + 1} / {journey.steps.length} ({progressPct}%)
                </p>
              </div>
            </div>

            {/* Live Voice + Progress Card */}
            <section
              aria-label="Guided navigation controls"
              className="rounded-3xl bg-white border border-slate-200 shadow-glass p-4 sm:p-5 space-y-4"
            >
              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                    {currentStep?.phase === 'outdoor' ? (
                      <Footprints className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Layers className="h-4 w-4 text-indigo-600" />
                    )}
                    {currentStep?.phase === 'outdoor'
                      ? 'Outdoor Walk'
                      : currentStep?.phase === 'transition'
                        ? 'Verified Entrance Transition'
                        : `Indoor Guidance · Floor ${activeFloor}`}
                  </span>
                  <span className="font-mono font-bold text-brand-blue">{progressPct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-brand-blue to-brand-cyan transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Current + Next Instruction */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div
                  role="status"
                  aria-live="polite"
                  className={`lg:col-span-8 rounded-2xl border p-4 space-y-1.5 ${
                    currentStep?.requiresArrivalConfirm && !arrivalConfirmed
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-blue">
                    {currentStep?.requiresArrivalConfirm && !arrivalConfirmed
                      ? 'Confirm Arrival'
                      : arrivalConfirmed && stepIdx === journey.steps.length - 1
                        ? 'Arrived'
                        : 'Current Instruction'}
                  </p>
                  <p className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                    {activeSpokenText}
                  </p>
                  {currentStep?.requiresArrivalConfirm && !arrivalConfirmed && (
                    <button
                      type="button"
                      onClick={handleConfirmArrival}
                      className="mt-2 min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      I&apos;ve Arrived — Confirm &amp; Announce
                    </button>
                  )}
                  {speechError && (
                    <p className="text-[11px] text-amber-800 font-medium">{speechError}</p>
                  )}
                  {!speechSupported && (
                    <p className="text-[11px] text-amber-800 font-medium">
                      Browser speech synthesis is unavailable — showing guided text instructions only.
                    </p>
                  )}
                </div>

                <div className="lg:col-span-4 rounded-2xl bg-slate-50/70 border border-slate-200 p-4 flex flex-col justify-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {nextStep ? 'Up Next' : 'Destination'}
                  </p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-800 leading-snug">
                    {nextStep ? nextStep.title : `${targetRoom.code} — ${targetRoom.name}`}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {nextStep ? nextStep.detail : `Floor ${targetRoom.floor} · ${targetRoom.wing}`}
                  </p>
                </div>
              </div>

              {/* Primary Playback & Multilingual Voice Controls */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleJump(Math.max(0, stepIdx - 1))}
                    disabled={stepIdx <= 0}
                    aria-label="Previous step"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  {status === 'playing' ? (
                    <button
                      type="button"
                      onClick={handlePause}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-5 py-2 text-xs font-bold text-navy-950 transition-colors"
                    >
                      <Pause className="h-4 w-4 fill-current" />
                      Pause
                    </button>
                  ) : status === 'paused' ? (
                    <button
                      type="button"
                      onClick={handleResume}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan px-5 py-2 text-xs font-bold text-white shadow-sm"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      Resume
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStart}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan px-5 py-2 text-xs font-bold text-white shadow-glow"
                    >
                      <Navigation className="h-4 w-4" />
                      {status === 'completed' ? 'Replay Guide' : 'Start Guided Voice'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleRepeat}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-3.5 py-2 text-xs font-bold text-slate-800 transition-colors"
                    aria-label="Repeat current instruction"
                  >
                    <Repeat className="h-4 w-4" />
                    <span className="hidden sm:inline">Repeat</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !muted;
                      setMuted(next);
                      mutedRef.current = next;
                      if (next) stopSpeech();
                    }}
                    aria-label={muted ? 'Unmute voice' : 'Mute voice'}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                      muted
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-slate-100 border-transparent text-slate-800 hover:bg-slate-200'
                    }`}
                  >
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    <span className="hidden sm:inline">{muted ? 'Muted' : 'Audio'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleJump(Math.min(journey.steps.length - 1, stepIdx + 1))}
                    disabled={stepIdx >= journey.steps.length - 1}
                    aria-label="Next step"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  {status !== 'idle' && (
                    <button
                      type="button"
                      onClick={() => {
                        sessionRef.current += 1;
                        clearTimer();
                        stopSpeech();
                        setStatus('idle');
                      }}
                      aria-label="Stop voice guide"
                      className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 text-xs font-bold text-rose-700"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                    </button>
                  )}
                </div>

                {/* Language, Gender Filter, Speed & Dynamic Voice Selector */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="inline-flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Voice language">
                    {(['en', 'hi', 'te'] as VoiceLanguage[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleLangChange(code)}
                        aria-pressed={language === code}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                          language === code ? 'bg-navy-900 text-white' : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        {VOICE_LANGUAGE_META[code].nativeLabel}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Voice gender preference"
                    value={genderPreference}
                    onChange={(e) => handleGenderChange(e.target.value as VoiceGenderPreference)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-bold text-slate-800"
                  >
                    <option value="any">Any voice</option>
                    <option value="female">Female voice</option>
                    <option value="male">Male voice</option>
                  </select>

                  <select
                    aria-label="Voice speed"
                    value={rate}
                    onChange={(e) => setRate(Number(e.target.value))}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-bold text-slate-800"
                  >
                    {VOICE_SPEED_OPTIONS.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}× speed
                      </option>
                    ))}
                  </select>

                  {voicePool.voices.length > 0 && (
                    <select
                      aria-label="Select voice"
                      value={selectedVoiceURI}
                      onChange={(e) => setSelectedVoiceURI(e.target.value)}
                      className="max-w-[180px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-800 truncate"
                    >
                      <option value="">Auto ({VOICE_LANGUAGE_META[language].label})</option>
                      {voicePool.voices.map((v) => {
                        const hint = inferVoiceGenderHint(v);
                        return (
                          <option key={v.voiceURI} value={v.voiceURI}>
                            {v.name}{hint !== 'unknown' ? ` · ${hint}` : ''} ({v.lang})
                          </option>
                        );
                      })}
                    </select>
                  )}
                </div>
              </div>

              {(voicePool.genderFallbackUsed || (voices.length > 0 && !voicePool.hasExactLanguageVoice)) && (
                <p className="text-[10.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
                  {!voicePool.hasExactLanguageVoice
                    ? `No dedicated ${VOICE_LANGUAGE_META[language].label} voice is installed in this browser — using the closest available fallback voice while keeping on-screen text in ${VOICE_LANGUAGE_META[language].label}.`
                    : `No ${genderPreference} voice detected for ${VOICE_LANGUAGE_META[language].label} in this browser — using the best available voice instead.`}
                </p>
              )}
              <p className="text-[10px] text-slate-500">
                Uses browser text-to-speech with session-saved preferences (not live AI conversation). Live GPS runs only during active outdoor navigation and stops indoors or when cancelled. Arrival is spoken only after you confirm.
              </p>
            </section>

            {/* Live Outdoor GPS Status Strip (shown only when tracking or a fix/warning exists outdoors) */}
            {!showIndoor && (liveGps.tracking || liveGps.position || liveGps.warning) && (
              <div
                role={liveGps.offRoute || liveGps.warning ? 'alert' : 'status'}
                className={`rounded-2xl border px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                  liveGps.offRoute || liveGps.stale || liveGps.warning
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : liveGps.nearGoal
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-blue-50 border-blue-200 text-blue-950'
                }`}
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="font-bold">
                    {liveGps.nearGoal
                      ? 'Near Main Block Entrance — ready for indoor floor plan'
                      : liveGps.offRoute
                        ? `Off-route detected (~${liveGps.distanceToRouteMeters}m from path)`
                        : liveGps.stale
                          ? 'Last known GPS position (stale)'
                          : liveGps.position
                            ? 'Live GPS active'
                            : 'Starting live GPS tracking…'}
                  </p>
                  {liveGps.warning && <p className="text-[11px]">{liveGps.warning}</p>}
                  {liveGps.nearGoal && (
                    <p className="text-[11px]">
                      GPS confirmed you near Main Block entrance — scan a floor QR code indoors for exact room/floor confirmation.
                    </p>
                  )}
                  {liveGps.position && (
                    <p className="text-[10.5px] font-mono opacity-85">
                      Source: GPS · Accuracy: ±{liveGps.position.accuracyMeters}m
                      {liveGps.remainingToGoalMeters !== null
                        ? ` · ~${liveGps.remainingToGoalMeters}m to Main Block`
                        : ''}
                      {' · '}Updated{' '}
                      {new Date(liveGps.position.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {liveGps.nearGoal && (
                    <button
                      type="button"
                      onClick={() => {
                        const firstIndoorIdx = journey.steps.findIndex((s) => s.phase !== 'outdoor');
                        if (firstIndoorIdx >= 0) handleJump(firstIndoorIdx);
                      }}
                      className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      Open Indoor Plan
                    </button>
                  )}
                  {liveGps.offRoute && liveGps.evaluation?.nearestBuilding && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextId = liveGps.evaluation!.nearestBuilding!.id;
                        setStartBuildingId(nextId);
                        updateUrlParams(nextId, targetRoomId, liftOnly);
                        setRecalcKey((k) => k + 1);
                      }}
                      className="rounded-xl bg-navy-900 hover:bg-brand-blue px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      Recalculate Route
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={liveGps.retry}
                    className="rounded-xl bg-white border border-slate-300 hover:bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-800"
                  >
                    Retry Location
                  </button>
                </div>
              </div>
            )}

            {/* Automatically Switched Visual View: Outdoor Leaflet Map ↔ Indoor Actual Floor Plan */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  {showIndoor
                    ? `Active View: Main Block Indoor Plan — Floor ${activeFloor}`
                    : 'Active View: Outdoor Campus Route (Leaflet)'}
                </p>
                {journey.outdoorRoute && (
                  <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => handleJump(0)}
                      className={`rounded-lg px-3 py-1 transition-colors ${
                        !showIndoor ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Outdoor Map
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const firstIndoorIdx = journey.steps.findIndex((s) => s.phase !== 'outdoor');
                        if (firstIndoorIdx >= 0) handleJump(firstIndoorIdx);
                      }}
                      className={`rounded-lg px-3 py-1 transition-colors ${
                        showIndoor ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Indoor Plan (F{activeFloor})
                    </button>
                  </div>
                )}
              </div>

              {!showIndoor && journey.outdoorRoute ? (
                <div className="h-[460px] sm:h-[520px] rounded-3xl overflow-hidden border border-slate-200 shadow-glass">
                  <CampusMap
                    selectedBuildingId={mainBlock.id}
                    activeCategory="all"
                    route={journey.outdoorRoute}
                    sourceId={startBuilding.id}
                    destId={mainBlock.id}
                    onSelectBuilding={() => {}}
                    liveUserPosition={
                      liveGps.position
                        ? {
                            latitude: liveGps.position.latitude,
                            longitude: liveGps.position.longitude,
                            accuracyMeters: liveGps.position.accuracyMeters,
                            stale: liveGps.stale,
                          }
                        : null
                    }
                  />
                </div>
              ) : (
                <IndoorFloorPlanViewer
                  initialFloor={activeFloor}
                  initialStartRoomId={DEFAULT_INDOOR_START_ID}
                  initialDestRoomId={targetRoom.id}
                  outdoorOriginLabel={!journey.alreadyInside ? startBuilding.name : null}
                  onDestChange={(room) => {
                    if (room) {
                      setTargetRoomId(room.id);
                      updateUrlParams(startBuildingId, room.id, liftOnly);
                    }
                  }}
                />
              )}
            </div>

            {/* Unified Step-by-Step Timeline */}
            <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
              <h2 className="font-display text-sm font-bold text-slate-900">
                Complete Journey Steps ({journey.steps.length})
              </h2>
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {journey.steps.map((st) => {
                  const active = st.index === stepIdx;
                  return (
                    <li key={st.index}>
                      <button
                        type="button"
                        onClick={() => handleJump(st.index)}
                        className={`w-full text-left rounded-xl border p-3 transition-all ${
                          active
                            ? 'bg-blue-50 border-brand-cyan ring-2 ring-cyan-500/20'
                            : st.phase === 'transition'
                              ? 'bg-amber-50/70 border-amber-300 hover:bg-amber-50'
                              : 'bg-slate-50 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 leading-snug">
                            {st.index + 1}. {st.title}
                          </span>
                          <span className="shrink-0 rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-slate-600">
                            {st.phase === 'outdoor'
                              ? 'Outdoor'
                              : st.phase === 'transition'
                                ? 'Entrance'
                                : `F${st.targetFloor ?? st.floor}`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">{st.detail}</p>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default UnifiedNavigatePage;
