import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CornerUpLeft,
  CornerUpRight,
  ExternalLink,
  Flag,
  Footprints,
  Info,
  Map as MapIcon,
  MapPin,
  Navigation,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Route,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCampusData } from '../context/CampusDataContext';
import { INDOOR_HOTSPOTS } from '../data/academicBlockFloorPlans';
import { VIIT_VERIFIED_LOCATIONS } from '../data/campusLocationsData';
import { VoiceNavigationState } from '../hooks/useVoiceNavigation';
import { formatDistance } from '../lib/pathfinding';
import {
  VOICE_LANGUAGE_META,
  VOICE_SPEED_OPTIONS,
  VoiceGenderPreference,
  VoiceLanguage,
  filterVoicesForPreferences,
} from '../lib/voiceGuidance';
import { RouteResult, RouteStep } from '../types/campus';

const UNMAPPED_LOCATIONS = VIIT_VERIFIED_LOCATIONS.filter(
  (loc) => loc.mapBuildingId === null && loc.id !== 'campus-anchor'
).sort((a, b) => a.name.localeCompare(b.name));

interface RoutePlannerPanelProps {
  sourceId: string;
  destId: string;
  activeSourceId: string;
  activeDestId: string;
  onSourceChange: (id: string) => void;
  onDestChange: (id: string) => void;
  onFindRoute: () => void;
  onSwap: () => void;
  onReset: () => void;
  onQuickPreset: (fromId: string, toId: string) => void;
  onViewMap?: () => void;
  route: RouteResult | null;
  validationError?: string | null;
  voiceNav: VoiceNavigationState;
}

export const RoutePlannerPanel: React.FC<RoutePlannerPanelProps> = ({
  sourceId,
  destId,
  activeSourceId,
  activeDestId,
  onSourceChange,
  onDestChange,
  onFindRoute,
  onSwap,
  onReset,
  onQuickPreset,
  onViewMap,
  route,
  validationError,
  voiceNav,
}) => {
  const { buildings } = useCampusData();
  const findLocationLabel = (id: string): { name: string; shortCode: string; mapped: boolean } | null => {
    const b = buildings.find((item) => item.id === id);
    if (b) return { name: b.name, shortCode: b.shortCode, mapped: true };
    const u = UNMAPPED_LOCATIONS.find((item) => item.id === id);
    if (u) return { name: u.name, shortCode: u.shortCode, mapped: false };
    return null;
  };
  const sortedMapped = [...buildings].sort((a, b) => a.name.localeCompare(b.name));
  const routedCount = sortedMapped.filter((b) => Boolean(b.entryNodeId)).length;
  const pendingPathCount = sortedMapped.length - routedCount;
  const keyIndoorDestinations = INDOOR_HOTSPOTS.filter((h) =>
    ['f1-c11', 'f1-c12', 'f1-e12', 'f2-g02', 'f3-g03', 'f4-g04'].includes(h.id)
  );
  const selectionDirty =
    Boolean(sourceId || destId) &&
    (sourceId !== activeSourceId || destId !== activeDestId);

  const activeStartInfo = activeSourceId ? findLocationLabel(activeSourceId) : null;
  const activeEndInfo = activeDestId ? findLocationLabel(activeDestId) : null;
  const hasUnmappedActive =
    Boolean(activeStartInfo && !activeStartInfo.mapped) ||
    Boolean(activeEndInfo && !activeEndInfo.mapped);

  const renderStepIcon = (maneuver: RouteStep['maneuver']) => {
    switch (maneuver) {
      case 'start':
        return <Navigation className="h-3.5 w-3.5 text-emerald-600" />;
      case 'arrive':
        return <Flag className="h-3.5 w-3.5 text-rose-600" />;
      case 'left':
        return <CornerUpLeft className="h-3.5 w-3.5 text-brand-blue" />;
      case 'right':
        return <CornerUpRight className="h-3.5 w-3.5 text-brand-blue" />;
      default:
        return <Footprints className="h-3.5 w-3.5 text-slate-500" />;
    }
  };

  const voicePool = React.useMemo(
    () =>
      filterVoicesForPreferences(
        voiceNav.voices,
        voiceNav.language,
        voiceNav.genderPreference
      ),
    [voiceNav.voices, voiceNav.language, voiceNav.genderPreference]
  );
  const matchingVoices = voicePool.voices;

  const progressPct =
    voiceNav.totalSteps > 1
      ? Math.round(((voiceNav.currentStepIndex + 1) / voiceNav.totalSteps) * 100)
      : 100;

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-200/80 shadow-glass overflow-hidden">
      {/* Dark Navy Header */}
      <div className="bg-gradient-to-br from-navy-950 to-navy-800 p-3.5 text-white">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-blue to-brand-cyan">
              <Route className="h-3.5 w-3.5 text-white" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold leading-none">Campus Route Finder</h2>
              <p className="text-[10px] text-cyan-300/90 mt-0.5">
                {routedCount} routed
                {pendingPathCount > 0 ? ` · ${pendingPathCount} path pending` : ''}
                {UNMAPPED_LOCATIONS.length > 0 ? ` · ${UNMAPPED_LOCATIONS.length} aerial-only` : ''}
              </p>
            </div>
          </div>
          {(sourceId || destId || activeSourceId || activeDestId) && (
            <button
              type="button"
              onClick={() => {
                voiceNav.stop();
                onReset();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2 py-1 text-[11px] font-semibold text-slate-200 transition-colors"
              aria-label="Reset route"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        {/* Source & Destination Selects */}
        <div className="relative space-y-2 pr-10">
          <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-2.5 py-2 focus-within:border-emerald-400/70">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-extrabold text-white shrink-0">
              A
            </span>
            <select
              value={sourceId}
              onChange={(e) => onSourceChange(e.target.value)}
              aria-label="Starting location"
              className="w-full bg-transparent text-xs font-medium text-white focus:outline-none [&>option]:text-slate-900 [&>optgroup]:text-slate-700 [&>optgroup]:font-bold"
            >
              <option value="">Select starting location...</option>
              <optgroup label={`Campus Locations (${sortedMapped.length})`}>
                {sortedMapped.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.shortCode}){!b.entryNodeId ? ' — Path Pending' : ''}
                  </option>
                ))}
              </optgroup>
              {UNMAPPED_LOCATIONS.length > 0 && (
                <optgroup label={`Aerial Map Only — Route Survey Pending (${UNMAPPED_LOCATIONS.length})`}>
                  {UNMAPPED_LOCATIONS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.shortCode}) — Pending GPS
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-2.5 py-2 focus-within:border-cyan-400/70">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500 text-[10px] font-extrabold text-navy-950 shrink-0">
              B
            </span>
            <select
              value={destId}
              onChange={(e) => onDestChange(e.target.value)}
              aria-label="Destination location"
              className="w-full bg-transparent text-xs font-medium text-white focus:outline-none [&>option]:text-slate-900 [&>optgroup]:text-slate-700 [&>optgroup]:font-bold"
            >
              <option value="">Select destination...</option>
              <optgroup label={`Campus Locations (${sortedMapped.length})`}>
                {sortedMapped.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.shortCode}){!b.entryNodeId ? ' — Path Pending' : ''}
                  </option>
                ))}
              </optgroup>
              {UNMAPPED_LOCATIONS.length > 0 && (
                <optgroup label={`Aerial Map Only — Route Survey Pending (${UNMAPPED_LOCATIONS.length})`}>
                  {UNMAPPED_LOCATIONS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.shortCode}) — Pending GPS
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <button
            type="button"
            onClick={onSwap}
            disabled={!sourceId && !destId}
            className="absolute right-0 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 border border-white/20 text-white hover:bg-brand-cyan hover:border-brand-cyan disabled:opacity-40 transition-all"
            title="Swap starting location and destination"
            aria-label="Swap starting location and destination"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Explicit Find Route Action */}
        <button
          type="button"
          onClick={onFindRoute}
          disabled={!sourceId || !destId}
          className={`mt-2.5 w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-bold shadow-sm transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
            selectionDirty && sourceId && destId
              ? 'bg-gradient-to-r from-cyan-400 to-brand-cyan text-navy-950 ring-2 ring-cyan-200/70 hover:brightness-105'
              : 'bg-gradient-to-r from-brand-blue to-brand-cyan text-white hover:brightness-105'
          }`}
        >
          <Navigation className="h-3.5 w-3.5" />
          {activeSourceId && activeDestId && selectionDirty ? 'Update Route' : 'Find Route'}
        </button>
      </div>

      {/* Results Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {validationError && (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-900"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <p className="font-medium leading-snug">{validationError}</p>
          </div>
        )}

        {selectionDirty && sourceId && destId && (activeSourceId || activeDestId) && (
          <div className="rounded-xl border border-cyan-200 bg-cyan-50/80 px-3 py-2 text-[11px] font-medium text-cyan-950 flex items-center gap-2">
            <Info className="h-3.5 w-3.5 shrink-0 text-cyan-700" />
            <span>
              Selection changed — click <strong>Update Route</strong> to display the new path on the map.
            </span>
          </div>
        )}

        {hasUnmappedActive && activeStartInfo && activeEndInfo ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-3 text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <div className="space-y-1">
                <p className="font-bold">Walkway route data not yet available</p>
                <p className="text-[11px] leading-relaxed text-amber-900">
                  Selected: <strong>{activeStartInfo.name}</strong> → <strong>{activeEndInfo.name}</strong>.
                  Exact GPS coordinates and verified pedestrian walkway paths have not been surveyed for{' '}
                  {!activeStartInfo.mapped && !activeEndInfo.mapped
                    ? 'either location'
                    : !activeStartInfo.mapped
                      ? activeStartInfo.name
                      : activeEndInfo.name}
                  . To avoid showing an inaccurate path, no route line is drawn on the Leaflet map.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {!activeStartInfo.mapped && (
                <Link
                  to={`/explore?view=overview&loc=${activeSourceId}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 px-3 py-1.5 text-[11px] font-bold text-amber-950 transition-colors"
                >
                  <ExternalLink className="h-3 w-3" />
                  Locate {activeStartInfo.shortCode} on Aerial Map
                </Link>
              )}
              {!activeEndInfo.mapped && (
                <Link
                  to={`/explore?view=overview&loc=${activeDestId}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 px-3 py-1.5 text-[11px] font-bold text-amber-950 transition-colors"
                >
                  <ExternalLink className="h-3 w-3" />
                  Locate {activeEndInfo.shortCode} on Aerial Map
                </Link>
              )}
            </div>
          </div>
        ) : !activeSourceId || !activeDestId ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center space-y-2.5">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-brand-blue">
              <Navigation className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">Choose starting point &amp; destination</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Pick two locations above and click <strong>Find Route</strong>, or try a sample walk:
              </p>
            </div>
            <div className="flex flex-col gap-1.5 pt-1">
              {[
                { from: 'hst-s', to: 'lib', label: 'Main Entrance → Central Library' },
                { from: 'hst-s', to: 'eng', label: 'Main Entrance → Dharithri Block' },
                { from: 'eng', to: 'can', label: 'Dharithri Block → Annapoorna Cafeteria' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onQuickPreset(preset.from, preset.to)}
                  className="rounded-xl bg-white border border-slate-200 hover:border-brand-cyan hover:text-brand-blue px-3 py-2 text-[11px] font-semibold text-slate-700 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-200 text-left space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  Indoor Rooms (Main Block F1–F4)
                </p>
                <Link to="/floor-plans" className="text-[10.5px] font-bold text-brand-blue hover:underline">
                  All {INDOOR_HOTSPOTS.length} →
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {keyIndoorDestinations.slice(0, 4).map((room) => (
                  <Link
                    key={room.id}
                    to={`/navigate?from=${encodeURIComponent(sourceId || 'hst-s')}&room=${encodeURIComponent(room.id)}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-indigo-50/70 border border-indigo-200/80 hover:border-indigo-400 px-3 py-1.5 text-[11px] font-semibold text-indigo-950 transition-colors"
                  >
                    <span className="truncate">
                      {room.code} — {room.name}
                    </span>
                    <span className="shrink-0 rounded bg-white border border-indigo-200 px-1.5 py-0.5 text-[9.5px] font-bold text-indigo-700">
                      F{room.floor}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : route && !route.found ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 space-y-2.5 text-xs text-amber-900">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <p className="font-medium leading-snug">{route.error}</p>
            </div>
            {(!route.start.entryNodeId || !route.end.entryNodeId) && (
              <div className="flex flex-wrap gap-2">
                {!route.start.entryNodeId && (
                  <Link
                    to={`/explore?view=overview&loc=${route.start.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 px-3 py-1.5 text-[11px] font-bold text-amber-950 transition-colors"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Locate {route.start.shortCode} on Aerial Map
                  </Link>
                )}
                {!route.end.entryNodeId && (
                  <Link
                    to={`/explore?view=overview&loc=${route.end.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 px-3 py-1.5 text-[11px] font-bold text-amber-950 transition-colors"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Locate {route.end.shortCode} on Aerial Map
                  </Link>
                )}
              </div>
            )}
            {(route.start.id === 'temple' || route.end.id === 'temple') && (
              <div className="space-y-2 pt-1 border-t border-amber-200">
                <p className="text-[10.5px] leading-snug text-amber-900">
                  <strong>Sri Sri Varasidhi Bhudhividata Vinayaka Temple</strong> (Plus Code: <code className="font-mono">P558+H5F</code>). Verified in-app walkway geometry is pending (official photo shows <strong>4 stone steps</strong> at the shrine gate — not step-free). Data needed: (1) entrance GPS, (2) footpath trace around Parking Area (<code className="font-mono">j_park_w</code>) or Main Entrance (<code className="font-mono">n_hst_s</code>).
                </p>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Sri+Sri+Varasidhi+Bhudhividata+Vinayaka+Temple+P558%2BH5F+VIIT+Duvvada+Visakhapatnam"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 px-3 py-1.5 text-[11px] font-bold text-amber-950 transition-colors"
                >
                  <ExternalLink className="h-3 w-3" />
                  Open in Google Maps
                </a>
              </div>
            )}
            {(route.start.id === 'g-foyer' || route.end.id === 'g-foyer') && (
              <p className="text-[10.5px] leading-snug text-amber-900 pt-1 border-t border-amber-200">
                <strong>Data needed to enable G Foyer routing:</strong> G Foyer is a separate campus destination beside Seminar Halls (not on Main Block F1–F4). To connect it to the walkway graph, please provide: (1) phone GPS at G Foyer entrance and (2) verified walking path connecting to Seminar Halls (<code className="font-mono">n_hum</code>).
              </p>
            )}
          </div>
        ) : route?.found ? (
          <>
            {/* Active Start (A) → Destination (B) Summary */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1.5 text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-extrabold text-white">
                  A
                </span>
                <span className="text-slate-500 font-semibold shrink-0">Start:</span>
                <span className="truncate font-bold text-slate-900">{route.start.name}</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-[9px] font-extrabold text-white">
                  B
                </span>
                <span className="text-slate-500 font-semibold shrink-0">Dest:</span>
                <span className="truncate font-bold text-slate-900">{route.end.name}</span>
              </div>
            </div>

            {/* Honest Disclaimer + Indoor Handoff + Mobile Map Shortcut */}
            <div className="flex flex-col gap-2">
              <div className="rounded-xl bg-amber-50 border border-amber-200/80 px-2.5 py-1.5 text-[10px] font-medium text-amber-800 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>Campus walkway path (OSM/PDF aligned · verify on site)</span>
              </div>
              {['adm', 'lib', 'hum'].includes(route.end.id) && (
                <Link
                  to={
                    route.end.id === 'lib'
                      ? `/navigate?from=${encodeURIComponent(route.start.id)}&room=f2-g02`
                      : `/navigate?from=${encodeURIComponent(route.start.id)}&room=f1-c12`
                  }
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2 px-3 text-xs font-bold text-white shadow-sm transition-colors"
                >
                  <MapIcon aria-hidden="true" className="h-3.5 w-3.5" />
                  Continue Inside · Unified Floor Guide (F1–F4)
                </Link>
              )}
              {onViewMap && (
                <button
                  type="button"
                  onClick={onViewMap}
                  className="lg:hidden w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 py-2 text-xs font-bold text-white transition-colors"
                >
                  <MapIcon className="h-3.5 w-3.5 text-cyan-300" />
                  View Route on Map
                </button>
              )}
            </div>

            {/* Distance & Time Summary */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200/80 p-2.5 text-center">
                <div className="inline-flex items-center gap-1 text-navy-900 font-display text-base font-bold">
                  <Clock className="h-3.5 w-3.5 text-brand-blue" />
                  {route.estimatedMinutes}m
                </div>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Est. Walk</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 text-center">
                <p className="font-display text-base font-bold text-navy-900">
                  {formatDistance(route.totalDistanceMeters)}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Distance</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 text-center">
                <p className="font-display text-base font-bold text-navy-900">
                  {route.coveredCount}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Covered</p>
              </div>
            </div>

            {/* Speech Synthesis Unavailable Fallback Banner */}
            {!voiceNav.speechSupported && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Speech synthesis is unavailable in this browser — showing step-by-step written directions instead.
                </span>
              </div>
            )}

            {/* Voice-Guided Navigation Control Card */}
            {voiceNav.status === 'idle' || voiceNav.status === 'completed' ? (
              <div className="rounded-2xl border border-cyan-200/80 bg-gradient-to-br from-navy-950 to-navy-800 p-3 text-white space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                      <span>
                        {voiceNav.status === 'completed' ? 'Route Guide Complete' : 'Voice-Guided Navigation'}
                      </span>
                    </p>
                    <p className="text-[10px] text-slate-300 mt-0.5">
                      {voiceNav.status === 'completed'
                        ? `You have reached ${route.end.name}.`
                        : 'Guided step-by-step preview · Not live GPS'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={voiceNav.toggleMute}
                    aria-label={voiceNav.muted ? 'Unmute voice guidance' : 'Mute voice guidance'}
                    title={voiceNav.muted ? 'Unmute' : 'Mute'}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                      voiceNav.muted
                        ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                        : 'bg-white/10 border-white/15 text-cyan-200 hover:bg-white/20'
                    }`}
                  >
                    {voiceNav.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                </div>

                {/* Language, Speed & Voice Selector */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                  <div className="inline-flex rounded-lg bg-white/10 p-0.5" role="group" aria-label="Voice language">
                    {(['en', 'hi', 'te'] as VoiceLanguage[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => voiceNav.setLanguage(code)}
                        aria-pressed={voiceNav.language === code}
                        className={`rounded-md px-2 py-1 text-[10px] font-bold transition-colors ${
                          voiceNav.language === code ? 'bg-cyan-400 text-navy-950' : 'text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        {VOICE_LANGUAGE_META[code].nativeLabel}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Voice gender preference"
                    value={voiceNav.genderPreference}
                    onChange={(e) =>
                      voiceNav.setGenderPreference(e.target.value as VoiceGenderPreference)
                    }
                    className="rounded-lg bg-white/10 border border-white/15 px-1.5 py-1 text-[10px] font-bold text-white [&>option]:text-slate-900"
                  >
                    <option value="any">Any voice</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                  <select
                    aria-label="Voice speed"
                    value={voiceNav.rate}
                    onChange={(e) => voiceNav.setRate(Number(e.target.value))}
                    className="rounded-lg bg-white/10 border border-white/15 px-2 py-1 text-[10px] font-bold text-white [&>option]:text-slate-900"
                  >
                    {VOICE_SPEED_OPTIONS.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}×
                      </option>
                    ))}
                  </select>
                  {matchingVoices.length > 0 && (
                    <select
                      aria-label="Select voice"
                      value={voiceNav.selectedVoiceURI}
                      onChange={(e) => voiceNav.setSelectedVoiceURI(e.target.value)}
                      className="max-w-[140px] rounded-lg bg-white/10 border border-white/15 px-2 py-1 text-[10px] font-medium text-white truncate [&>option]:text-slate-900"
                    >
                      <option value="">Auto voice</option>
                      {matchingVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <button
                  type="button"
                  onClick={voiceNav.start}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan py-2.5 px-3 text-xs font-bold text-white shadow-glow hover:brightness-105 active:scale-[0.98] transition-all"
                >
                  {voiceNav.speechSupported && !voiceNav.muted ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )}
                  {voiceNav.status === 'completed' ? 'Replay Voice Navigation' : 'Start Voice Navigation'}
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-cyan-400/50 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-3.5 text-white shadow-glass space-y-3 animate-fade-in">
                {/* Status Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                        voiceNav.status === 'playing'
                          ? 'bg-cyan-400 animate-pulse'
                          : 'bg-amber-400'
                      }`}
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 truncate">
                      {voiceNav.status === 'paused'
                        ? 'Paused'
                        : !voiceNav.speechSupported || voiceNav.muted
                        ? 'Written Mode'
                        : 'Speaking Live'}
                      {' · '}Step {voiceNav.currentStepIndex + 1} of {voiceNav.totalSteps}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={voiceNav.toggleMute}
                    aria-label={voiceNav.muted ? 'Unmute voice guidance' : 'Mute voice guidance'}
                    title={voiceNav.muted ? 'Unmute' : 'Mute'}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold border transition-colors ${
                      voiceNav.muted
                        ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                        : 'bg-white/10 border-white/15 text-cyan-200 hover:bg-white/20'
                    }`}
                  >
                    {voiceNav.muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                    <span>{voiceNav.muted ? 'Muted' : 'Audio'}</span>
                  </button>
                </div>

                {/* Live Current Instruction */}
                <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2.5 space-y-1">
                  <p className="text-xs sm:text-[13px] font-semibold text-white leading-snug">
                    {voiceNav.currentText}
                  </p>
                  {voiceNav.speechError && (
                    <p className="text-[10px] text-amber-300 font-medium">{voiceNav.speechError}</p>
                  )}
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-blue to-cyan-300 transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {/* Active Language & Speed Row */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <div className="inline-flex rounded-lg bg-white/10 p-0.5" role="group" aria-label="Voice language">
                    {(['en', 'hi', 'te'] as VoiceLanguage[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => voiceNav.setLanguage(code)}
                        aria-pressed={voiceNav.language === code}
                        className={`rounded-md px-2 py-0.5 font-bold transition-colors ${
                          voiceNav.language === code ? 'bg-cyan-400 text-navy-950' : 'text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        {VOICE_LANGUAGE_META[code].nativeLabel}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Voice speed"
                    value={voiceNav.rate}
                    onChange={(e) => voiceNav.setRate(Number(e.target.value))}
                    className="rounded-lg bg-white/10 border border-white/15 px-1.5 py-0.5 font-bold text-white [&>option]:text-slate-900"
                  >
                    {VOICE_SPEED_OPTIONS.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}×
                      </option>
                    ))}
                  </select>
                </div>

                {/* Controls Row: Prev | Pause/Resume | Repeat | Stop | Next */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={voiceNav.prevStep}
                    disabled={voiceNav.currentStepIndex <= 0}
                    aria-label="Previous step"
                    title="Previous step"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/15 text-white hover:bg-white/20 disabled:opacity-35 transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  {voiceNav.status === 'playing' ? (
                    <button
                      type="button"
                      onClick={voiceNav.pause}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-amber-500 hover:bg-amber-400 text-navy-950 text-xs font-bold transition-colors"
                    >
                      <Pause className="h-3.5 w-3.5 fill-current" />
                      Pause
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={voiceNav.resume}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 text-xs font-bold transition-colors"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Resume
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={voiceNav.repeat}
                    aria-label="Repeat instruction"
                    title="Repeat instruction"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/15 text-cyan-200 hover:bg-white/20 transition-colors"
                  >
                    <Repeat className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={voiceNav.stop}
                    aria-label="Stop guidance"
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-bold transition-colors"
                  >
                    <Square className="h-3 w-3 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={voiceNav.nextStep}
                    disabled={voiceNav.currentStepIndex >= voiceNav.totalSteps - 1}
                    aria-label="Next step"
                    title="Next step"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/15 text-white hover:bg-white/20 disabled:opacity-35 transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-[10px] text-slate-400 text-center">
                  Simulated step-by-step guidance · Not real-time GPS tracking
                </p>
              </div>
            )}

            {/* Step-by-step Directions List (clickable to jump & speak) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Step-by-Step Directions
                </h3>
                <span className="text-[10px] font-medium text-slate-400">Tap a step to hear it</span>
              </div>
              {route.steps.map((step) => {
                const isActiveStep =
                  (voiceNav.isActive || voiceNav.status === 'completed') &&
                  step.index === voiceNav.currentStepIndex;
                return (
                  <button
                    key={step.index}
                    type="button"
                    onClick={() => voiceNav.jumpToStep(step.index)}
                    className={`w-full flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                      isActiveStep
                        ? 'bg-blue-50 border-brand-cyan ring-2 ring-cyan-500/20 shadow-sm'
                        : 'border-slate-100 bg-slate-50/60 hover:bg-white hover:border-slate-200'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border shadow-sm ${
                        isActiveStep ? 'bg-navy-900 border-navy-900 text-cyan-300' : 'bg-white border-slate-200'
                      }`}
                    >
                      {isActiveStep ? (
                        <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
                      ) : (
                        renderStepIcon(step.maneuver)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 leading-snug">{step.instruction}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{step.detail}</p>
                    </div>
                    {step.distanceMeters > 0 && (
                      <span className="shrink-0 rounded-md bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {step.distanceMeters}m
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};
