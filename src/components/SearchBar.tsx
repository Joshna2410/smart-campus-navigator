import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  Clock,
  Layers,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useCampusData } from '../context/CampusDataContext';
import { INDOOR_HOTSPOTS, INDOOR_TYPE_META, IndoorHotspot } from '../data/academicBlockFloorPlans';
import { CATEGORIES } from '../data/campusData';
import { PANORAMA_SCENES, getPanoramaByBuildingId } from '../data/panoramaData';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { getCategoryIcon } from '../lib/icons';
import {
  SmartDestinationMatch,
  parseSmartDestinationQuery,
} from '../lib/smartQueryParser';
import { loadSessionVoicePreferences } from '../lib/voiceGuidance';
import { CampusBuilding, LocationCategory } from '../types/campus';

const POPULAR_ROOM_IDS = ['f2-g02', 'f3-g03', 'f4-g04', 'f1-c12', 'f1-e12'];

interface SearchBarProps {
  query: string;
  onQueryChange: (val: string) => void;
  activeCategory: LocationCategory | 'all';
  onSelectBuilding: (building: CampusBuilding) => void;
  onRouteToBuilding: (building: CampusBuilding) => void;
  defaultStartId?: string;
  placeholder?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onQueryChange,
  activeCategory,
  onSelectBuilding,
  onRouteToBuilding,
  defaultStartId = 'hst-s',
  placeholder = 'Type or speak room (G-02, AB-04), Central Library, G Foyer...',
}) => {
  const navigate = useNavigate();
  const { buildings } = useCampusData();
  const [open, setOpen] = useState(false);
  const [voiceStatusMsg, setVoiceStatusMsg] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const parsed = useMemo(
    () => parseSmartDestinationQuery(query, buildings, 12),
    [query, buildings]
  );

  const visibleSuggestions = useMemo(() => {
    if (activeCategory === 'all') return parsed.suggestions;
    return parsed.suggestions.filter(
      (s) => s.kind === 'room' || s.building?.category === activeCategory
    );
  }, [parsed.suggestions, activeCategory]);

  const roomMatches = useMemo(
    () => visibleSuggestions.filter((m) => m.kind === 'room' && m.room),
    [visibleSuggestions]
  );
  const buildingMatches = useMemo(
    () => visibleSuggestions.filter((m) => m.kind === 'building' && m.building),
    [visibleSuggestions]
  );

  const popularRooms = useMemo(
    () =>
      POPULAR_ROOM_IDS.map((id) => INDOOR_HOTSPOTS.find((r) => r.id === id)).filter(
        (r): r is IndoorHotspot => Boolean(r)
      ),
    []
  );

  const navigateToRoom = useCallback(
    (room: IndoorHotspot, liftOnly = false) => {
      setOpen(false);
      setVoiceStatusMsg(null);
      const liftParam = liftOnly ? '&lift=1' : '';
      navigate(
        `/navigate?from=${encodeURIComponent(defaultStartId)}&room=${encodeURIComponent(room.id)}${liftParam}`
      );
    },
    [navigate, defaultStartId]
  );

  const handleConfirmMatch = useCallback(
    (match: SmartDestinationMatch, liftOnly = false) => {
      if (match.kind === 'room' && match.room) {
        navigateToRoom(match.room, liftOnly);
      } else if (match.kind === 'building' && match.building) {
        setOpen(false);
        setVoiceStatusMsg(null);
        onRouteToBuilding(match.building);
      }
    },
    [navigateToRoom, onRouteToBuilding]
  );

  const handleVoiceResult = useCallback(
    (spoken: string) => {
      onQueryChange(spoken);
      setOpen(true);
      const res = parseSmartDestinationQuery(spoken, buildings, 10);
      if (res.status === 'exact' && res.bestMatch) {
        setVoiceStatusMsg(
          `Heard "${spoken}" — matched ${res.bestMatch.code} ${res.bestMatch.label}${res.liftOnly ? ' (Lift only)' : ''}.`
        );
        handleConfirmMatch(res.bestMatch, res.liftOnly);
      } else if (res.status === 'ambiguous') {
        setVoiceStatusMsg(
          `Heard "${spoken}" — multiple matches found. Please choose one below.`
        );
      } else {
        setVoiceStatusMsg(
          `Heard "${spoken}" — no exact destination found. Try a room number like G-02 or Central Library.`
        );
      }
    },
    [buildings, onQueryChange, handleConfirmMatch]
  );

  const voiceInput = useVoiceInput(handleVoiceResult);

  const toggleVoiceSearch = () => {
    if (voiceInput.listening) {
      voiceInput.stop();
      return;
    }
    setVoiceStatusMsg(null);
    setOpen(true);
    const prefs = loadSessionVoicePreferences();
    voiceInput.start(prefs.language);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && query.trim().length > 0) {
      e.preventDefault();
      if (parsed.status === 'exact' && parsed.bestMatch) {
        handleConfirmMatch(parsed.bestMatch, parsed.liftOnly);
      } else {
        setOpen(true);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full space-y-1.5">
      <div
        className={`flex items-center gap-2 rounded-2xl border bg-white pl-3.5 pr-2 py-2 transition-all duration-200 ${
          voiceInput.listening
            ? 'border-rose-500 ring-4 ring-rose-500/15 shadow-glass'
            : open
              ? 'border-brand-cyan ring-4 ring-cyan-500/15 shadow-glass'
              : 'border-slate-200 shadow-sm hover:border-slate-300'
        }`}
      >
        <Search aria-hidden="true" className="h-4 w-4 text-brand-blue shrink-0" />
        <input
          type="search"
          value={voiceInput.listening && voiceInput.transcript ? voiceInput.transcript : query}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setVoiceStatusMsg(null);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={voiceInput.listening ? 'Listening… say G-02, Central Library, AB-04…' : placeholder}
          aria-label="Search or speak campus buildings and Main Block rooms"
          className="w-full min-h-[34px] bg-transparent text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none"
        />
        {query && !voiceInput.listening && (
          <button
            type="button"
            onClick={() => {
              onQueryChange('');
              setVoiceStatusMsg(null);
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={toggleVoiceSearch}
          aria-label={voiceInput.listening ? 'Stop voice search' : 'Speak a destination'}
          aria-pressed={voiceInput.listening}
          title={
            voiceInput.supported
              ? voiceInput.listening
                ? 'Listening — tap to stop'
                : 'Speak room number or location (e.g. "Take me to G-02")'
              : 'Voice input unavailable in this browser'
          }
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all ${
            voiceInput.listening
              ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
              : voiceInput.supported
                ? 'bg-blue-50 border-blue-200 text-brand-blue hover:bg-brand-blue hover:text-white'
                : 'bg-slate-100 border-slate-200 text-slate-400'
          }`}
        >
          {voiceInput.listening ? (
            <MicOff aria-hidden="true" className="h-4 w-4" />
          ) : (
            <Mic aria-hidden="true" className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Voice Search Feedback */}
      {(voiceInput.error || voiceStatusMsg) && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-start gap-2 rounded-xl border px-3 py-1.5 text-[11px] font-medium ${
            voiceInput.error
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-cyan-200 bg-cyan-50/90 text-cyan-950'
          }`}
        >
          <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{voiceInput.error ?? voiceStatusMsg}</span>
        </div>
      )}

      {/* Popular Destinations (shown when focused with empty query) */}
      {open && query.trim().length === 0 && (
        <div className="absolute left-0 right-0 top-full z-[1200] mt-1 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white/98 p-2.5 shadow-glass-lg backdrop-blur-xl animate-fade-in space-y-2">
          <div className="flex items-center justify-between px-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1">
              <Sparkles aria-hidden="true" className="h-3 w-3 text-cyan-600" />
              Popular Destinations
            </p>
            <span className="text-[10px] text-slate-400">One-tap guided route</span>
          </div>
          <div className="space-y-1">
            {popularRooms.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => navigateToRoom(r, false)}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 hover:bg-indigo-50 text-left transition-colors"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white text-[10px] font-extrabold font-mono">
                  {r.code}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-900">{r.name}</p>
                  <p className="text-[10.5px] text-slate-600 truncate">
                    Room · Main Block Floor {r.floor} · {r.wing}
                  </p>
                </div>
                <span className="rounded-lg bg-indigo-100 text-indigo-800 px-2 py-0.5 text-[10px] font-bold shrink-0">
                  F{r.floor}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search Results (Rooms + Outdoor Locations) */}
      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-full z-[1200] mt-1 max-h-96 overflow-y-auto rounded-2xl border border-slate-200 bg-white/98 p-2 shadow-glass-lg backdrop-blur-xl animate-fade-in space-y-2">
          {parsed.liftOnly && (
            <div className="mx-1 rounded-xl bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 text-[10.5px] font-semibold text-indigo-900">
              Accessible lift-only route requested — will select lift navigation automatically.
            </div>
          )}

          {parsed.status === 'ambiguous' && visibleSuggestions.length > 1 && (
            <div className="mx-1 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[10.5px] font-semibold text-amber-900">
              Multiple matches found for &ldquo;{parsed.cleanedQuery}&rdquo; — please tap your exact destination to confirm:
            </div>
          )}

          {buildingMatches.length === 0 && roomMatches.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <p className="text-xs font-bold text-slate-800">No matching rooms or locations</p>
              <p className="mt-1 text-[11px] text-slate-500">
                Try &quot;G-02&quot;, &quot;Take me to Central Library&quot;, &quot;AB-04 lift&quot;, &quot;C-12&quot;, &quot;G Foyer&quot;, or &quot;Temple&quot;.
              </p>
            </div>
          ) : (
            <>
              {roomMatches.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-indigo-700 inline-flex items-center gap-1">
                    <Layers aria-hidden="true" className="h-3 w-3" />
                    Indoor Rooms · Main Block ({roomMatches.length})
                  </p>
                  {roomMatches.map((m) => {
                    const r = m.room!;
                    const isBest = parsed.bestMatch?.id === m.id && parsed.bestMatch.kind === 'room';
                    return (
                      <div
                        key={r.id}
                        onClick={() => navigateToRoom(r, parsed.liftOnly)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') navigateToRoom(r, parsed.liftOnly);
                        }}
                        className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 cursor-pointer transition-colors ${
                          isBest
                            ? 'bg-indigo-50 ring-1 ring-indigo-300'
                            : 'hover:bg-indigo-50/70'
                        }`}
                      >
                        <div
                          className="flex h-9 min-w-[44px] px-1 shrink-0 items-center justify-center rounded-lg text-white text-[10.5px] font-extrabold font-mono"
                          style={{ backgroundColor: INDOOR_TYPE_META[r.type].color }}
                        >
                          {r.code}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900">{r.name}</p>
                          <p className="truncate text-[10.5px] text-slate-600">
                            Floor {r.floor} · {r.wing} · {INDOOR_TYPE_META[r.type].label}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1.5 text-[10px] font-bold text-white">
                          <Navigation aria-hidden="true" className="h-3 w-3" />
                          Go
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {buildingMatches.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1">
                    <Building2 aria-hidden="true" className="h-3 w-3" />
                    Buildings &amp; Facilities ({buildingMatches.length})
                  </p>
                  {buildingMatches.map((m) => {
                    const b = m.building!;
                    const meta = CATEGORIES[b.category];
                    const Icon = getCategoryIcon(b.category);
                    const pending = !b.entryNodeId;
                    const isBest = parsed.bestMatch?.id === m.id && parsed.bestMatch.kind === 'building';
                    return (
                      <div
                        key={b.id}
                        onClick={() => {
                          onSelectBuilding(b);
                          setOpen(false);
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onSelectBuilding(b);
                            setOpen(false);
                          }
                        }}
                        className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 cursor-pointer transition-colors ${
                          isBest ? 'bg-blue-50 ring-1 ring-blue-300' : 'hover:bg-blue-50/70'
                        }`}
                      >
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                          style={{ backgroundColor: meta.color }}
                        >
                          <Icon aria-hidden="true" className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900">{b.name}</p>
                          <p className="truncate text-[10.5px] text-slate-500 flex items-center gap-1">
                            <MapPin aria-hidden="true" className="h-3 w-3 shrink-0" />
                            {meta.label} · {b.shortCode}
                          </p>
                        </div>
                        {(() => {
                          const pano = getPanoramaByBuildingId(b.id);
                          if (!pano) return null;
                          return (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpen(false);
                                navigate(`/explore/${pano.id}`);
                              }}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-[10px] font-bold text-white transition-colors"
                            >
                              View Panorama
                            </button>
                          );
                        })()}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRouteToBuilding(b);
                            setOpen(false);
                          }}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-colors ${
                            pending
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-navy-900 hover:bg-brand-blue text-white'
                          }`}
                        >
                          {pending ? (
                            <>
                              <Clock aria-hidden="true" className="h-3 w-3" />
                              Pending
                            </>
                          ) : (
                            <>
                              <Navigation aria-hidden="true" className="h-3 w-3" />
                              Route
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {(() => {
                const q = query.trim().toLowerCase();
                if (!q) return null;
                const unmappedPanos = PANORAMA_SCENES.filter(
                  (s) =>
                    s.viewerMode === 'horizontal-panorama' &&
                    !s.buildingId &&
                    (s.title.toLowerCase().includes(q) || s.id.toLowerCase().includes(q))
                );
                if (unmappedPanos.length === 0) return null;
                return (
                  <div className="space-y-1">
                    <p className="px-2.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      Panorama Only ({unmappedPanos.length})
                    </p>
                    {unmappedPanos.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          navigate(`/explore/${p.id}`);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 hover:bg-emerald-50 text-left transition-colors"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                          360°
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900">{p.title}</p>
                          <p className="truncate text-[10.5px] text-slate-500">
                            Wide stitched panorama · Map pin pending
                          </p>
                        </div>
                        <span className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white shrink-0">
                          View Panorama
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}
    </div>
  );
};
