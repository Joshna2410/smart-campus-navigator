import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Crosshair,
  HelpCircle,
  Loader2,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { getPanoramaByBuildingId } from '../data/panoramaData';
import {
  VISITOR_GROUP_LABELS,
  VISITOR_GROUP_ORDER,
  VisitorGroupId,
  getVisitorLabel,
} from '../data/visitorLabels';
import { CampusGpsResult, locateNearestCampusBuilding } from '../lib/geolocation';
import { CampusBuilding } from '../types/campus';

interface UseMyLocationPanelProps {
  buildings: CampusBuilding[];
  currentStartId: string;
  onSelectStart: (buildingId: string) => void;
  /** Optional callback to highlight the suggested landmark on the campus map */
  onHighlightBuilding?: (buildingId: string) => void;
  /** Dark theme for hero headers (e.g. UnifiedNavigatePage), light theme for sidebar panels */
  tone?: 'light' | 'dark';
}

/**
 * Shared opt-in "Use My Location" panel with visitor-friendly landmark names,
 * grouped manual starting-point picker, 3-tier GPS accuracy handling, and
 * expandable "New to VIIT?" helper.
 * - Requests GPS ONLY on explicit click (no continuous tracking, no storage).
 * - Never matches or lists Path Pending locations (Temple / G Foyer).
 */
export const UseMyLocationPanel: React.FC<UseMyLocationPanelProps> = ({
  buildings,
  currentStartId,
  onSelectStart,
  onHighlightBuilding,
  tone = 'light',
}) => {
  const [busy, setBusy] = useState(false);
  const [slowHint, setSlowHint] = useState(false);
  const [result, setResult] = useState<CampusGpsResult | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const slowTimerRef = useRef<number | null>(null);

  // Strictly verified routable locations, grouped for first-time visitors
  const groupedRoutable = useMemo(() => {
    const groups = new Map<VisitorGroupId, CampusBuilding[]>();
    for (const g of VISITOR_GROUP_ORDER) groups.set(g, []);
    for (const b of buildings) {
      if (!b.entryNodeId) continue;
      const meta = getVisitorLabel(b);
      groups.get(meta.group)!.push(b);
    }
    return VISITOR_GROUP_ORDER.map((g) => ({
      id: g,
      label: VISITOR_GROUP_LABELS[g],
      items: (groups.get(g) ?? []).sort((a, b) =>
        getVisitorLabel(a).friendlyName.localeCompare(getVisitorLabel(b).friendlyName)
      ),
    })).filter((grp) => grp.items.length > 0);
  }, [buildings]);

  const currentStart = useMemo(
    () => buildings.find((b) => b.id === currentStartId) ?? null,
    [buildings, currentStartId]
  );
  const currentStartMeta = currentStart ? getVisitorLabel(currentStart) : null;

  useEffect(() => {
    return () => {
      if (slowTimerRef.current !== null) window.clearTimeout(slowTimerRef.current);
    };
  }, []);

  const handleDetect = async () => {
    setBusy(true);
    setSlowHint(false);
    setShowPicker(false);
    setResult(null);

    if (slowTimerRef.current !== null) window.clearTimeout(slowTimerRef.current);
    slowTimerRef.current = window.setTimeout(() => setSlowHint(true), 5000);

    const res = await locateNearestCampusBuilding(buildings);

    if (slowTimerRef.current !== null) {
      window.clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
    setBusy(false);
    setSlowHint(false);
    setResult(res);

    if (res.nearestBuilding) {
      onHighlightBuilding?.(res.nearestBuilding.id);
    }
    if (res.ok && res.nearestBuilding) {
      onSelectStart(res.nearestBuilding.id);
    }
  };

  const isDark = tone === 'dark';
  const suggestedMeta = result?.nearestBuilding ? getVisitorLabel(result.nearestBuilding) : null;
  const suggestedPanorama = result?.nearestBuilding
    ? getPanoramaByBuildingId(result.nearestBuilding.id)
    : null;

  return (
    <div className="space-y-2">
      {/* Main Row: Use My Location + Friendly Current Start + Helper Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => void handleDetect()}
          disabled={busy}
          className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition-colors disabled:opacity-70 ${
            isDark
              ? 'bg-emerald-600/90 hover:bg-emerald-500 border-emerald-400/40 text-white'
              : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-900'
          }`}
        >
          {busy ? (
            <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Crosshair aria-hidden="true" className="h-3.5 w-3.5" />
          )}
          {busy ? 'Detecting your location…' : 'Use My Location'}
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`text-[10.5px] font-medium truncate ${
              isDark ? 'text-slate-200' : 'text-slate-600'
            }`}
          >
            Start:{' '}
            <strong className={isDark ? 'text-white' : 'text-slate-900'}>
              {currentStartMeta ? currentStartMeta.friendlyName : 'Select start'}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => setShowPicker((v) => !v)}
            className={`shrink-0 text-[10.5px] font-bold underline ${
              isDark ? 'text-cyan-300 hover:text-cyan-200' : 'text-brand-blue hover:text-navy-900'
            }`}
          >
            {showPicker ? 'Close' : 'Change'}
          </button>
          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            aria-expanded={showHelp}
            aria-label="New to VIIT? Help guide"
            title="New to VIIT?"
            className={`shrink-0 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
              isDark
                ? 'bg-white/10 hover:bg-white/20 text-cyan-200'
                : 'bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-brand-blue'
            }`}
          >
            <HelpCircle aria-hidden="true" className="h-3 w-3" />
            <span className="hidden sm:inline">New?</span>
          </button>
        </div>
      </div>

      {/* Expandable "New to VIIT?" Visitor Helper */}
      {showHelp && (
        <div
          className={`rounded-xl border p-3 text-[11px] space-y-1.5 leading-snug ${
            isDark
              ? 'bg-white/10 border-white/20 text-slate-100'
              : 'bg-blue-50/70 border-blue-200 text-slate-800'
          }`}
        >
          <p className="font-bold">New to VIIT?</p>
          <p className="opacity-90">
            First time at VIIT? Not sure where you are? Choose <strong>Main Gate</strong> if you have just entered the campus, or use your current location to find the nearest verified landmark.
          </p>
          <Link
            to="/explore"
            className={`inline-flex items-center gap-1 font-bold underline ${
              isDark ? 'text-cyan-300 hover:text-cyan-200' : 'text-brand-blue hover:text-navy-900'
            }`}
          >
            <Compass aria-hidden="true" className="h-3 w-3" />
            Explore 360° campus panoramas
          </Link>
        </div>
      )}

      {/* Slow Detection Notice */}
      {busy && slowHint && (
        <div
          role="status"
          className={`rounded-xl border px-3 py-2 text-[10.5px] flex items-center justify-between gap-2 ${
            isDark
              ? 'bg-white/10 border-white/20 text-slate-100'
              : 'bg-blue-50 border-blue-200 text-blue-950'
          }`}
        >
          <span>Still finding your location — you can wait or pick manually.</span>
          <button
            type="button"
            onClick={() => setShowPicker(true)}
            className="shrink-0 font-bold underline"
          >
            Choose manually
          </button>
        </div>
      )}

      {/* Grouped Visitor-Friendly Starting Point Picker */}
      {showPicker && (
        <div
          className={`rounded-xl border p-3 space-y-2 ${
            isDark
              ? 'bg-navy-950/75 border-white/20 text-white'
              : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}
        >
          <label
            htmlFor={`manual-start-${tone}`}
            className="block text-[10px] font-bold uppercase tracking-wider opacity-80"
          >
            Choose Another Starting Point
          </label>
          <select
            id={`manual-start-${tone}`}
            value={currentStartId}
            onChange={(e) => {
              const id = e.target.value;
              onSelectStart(id);
              onHighlightBuilding?.(id);
              setShowPicker(false);
            }}
            className={`w-full min-h-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:outline-none ${
              isDark
                ? 'bg-navy-900 border-white/20 text-white [&>option]:text-slate-900 [&>optgroup]:text-slate-600 [&>optgroup]:font-bold'
                : 'bg-white border-slate-300 text-slate-900 [&>optgroup]:font-bold'
            }`}
          >
            {groupedRoutable.map((grp) => (
              <optgroup key={grp.id} label={grp.label}>
                {grp.items.map((b) => {
                  const m = getVisitorLabel(b);
                  return (
                    <option key={b.id} value={b.id}>
                      {m.friendlyName} ({m.officialName})
                    </option>
                  );
                })}
              </optgroup>
            ))}
          </select>
          {currentStartMeta && (
            <p className="text-[10.5px] opacity-80 leading-snug">
              {currentStartMeta.shortDescription}
            </p>
          )}
        </div>
      )}

      {/* Compact Friendly GPS Result / Suggestion / Error Card */}
      {result && !busy && (
        <div
          role={result.ok ? 'status' : 'alert'}
          className={`rounded-xl border p-3 text-[11px] space-y-2 ${
            result.ok
              ? isDark
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-50'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : isDark
                ? 'bg-amber-500/20 border-amber-400/40 text-amber-50'
                : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {result.ok ? (
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 mt-0.5 text-emerald-500" />
            ) : (
              <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
            )}
            <div className="min-w-0 space-y-0.5">
              <p className="font-bold text-xs leading-snug">{result.headline}</p>
              {suggestedMeta && (
                <>
                  <p className="font-semibold opacity-95">{suggestedMeta.officialName}</p>
                  <p className="opacity-90 leading-snug">{suggestedMeta.shortDescription}</p>
                </>
              )}
              <p className="opacity-85 leading-snug">{result.reason}</p>
            </div>
          </div>

          {/* Live Location Intelligence Details */}
          {(typeof result.latitude === 'number' ||
            typeof result.accuracyMeters === 'number' ||
            typeof result.distanceToNearestMeters === 'number' ||
            typeof result.insideCampus === 'boolean') && (
            <div
              className={`rounded-lg px-2.5 py-2 text-[10px] space-y-1 ${
                isDark ? 'bg-black/25 text-slate-100' : 'bg-white/85 border border-slate-200/80 text-slate-700'
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-semibold">
                <span>Source: GPS detected</span>
                {typeof result.insideCampus === 'boolean' && (
                  <span>{result.insideCampus ? 'Inside campus' : 'Outside campus'}</span>
                )}
                {typeof result.accuracyMeters === 'number' && (
                  <span>GPS accuracy: ±{result.accuracyMeters} metres</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono opacity-90">
                {typeof result.latitude === 'number' && typeof result.longitude === 'number' && (
                  <span>
                    {result.latitude.toFixed(5)}, {result.longitude.toFixed(5)}
                  </span>
                )}
                {typeof result.distanceToNearestMeters === 'number' && (
                  <span>~{result.distanceToNearestMeters} m away</span>
                )}
                {typeof result.timestamp === 'number' && (
                  <span className="font-sans">
                    Updated {new Date(result.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                )}
              </div>
              {result.matchedNodeLabel && (
                <p className="opacity-90">
                  Nearest verified navigation point: <strong>{result.matchedNodeLabel}</strong>
                </p>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {result.requiresConfirmation && result.nearestBuilding && suggestedMeta && (
              <button
                type="button"
                onClick={() => {
                  const chosen = result.nearestBuilding!;
                  onSelectStart(chosen.id);
                  onHighlightBuilding?.(chosen.id);
                  setResult({
                    ...result,
                    ok: true,
                    status: 'inside-campus',
                    requiresConfirmation: false,
                    headline: `Starting point set to ${suggestedMeta.friendlyName}.`,
                    reason: `Approximate starting point (~${result.distanceToNearestMeters}m away, GPS accuracy: ${result.accuracyMeters} metres).`,
                  });
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-[10.5px] font-bold text-white transition-colors"
              >
                <CheckCircle2 className="h-3 w-3" />
                Use This Starting Point
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleDetect()}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[10.5px] font-bold transition-colors ${
                isDark
                  ? 'bg-white/15 hover:bg-white/25 border-white/25 text-white'
                  : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
              }`}
            >
              <RefreshCw className="h-3 w-3" />
              Try Again
            </button>
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[10.5px] font-bold transition-colors ${
                isDark
                  ? 'bg-white/10 hover:bg-white/20 border-white/20 text-cyan-200'
                  : 'bg-white hover:bg-blue-50 border-slate-300 text-brand-blue'
              }`}
            >
              Choose Another Location
            </button>
            {suggestedPanorama && (
              <Link
                to={`/explore/${suggestedPanorama.id}`}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[10.5px] font-bold transition-colors ${
                  isDark
                    ? 'bg-indigo-500/30 hover:bg-indigo-500/50 border-indigo-300/40 text-indigo-100'
                    : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-900'
                }`}
              >
                <Compass className="h-3 w-3" />
                View 360° Preview
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UseMyLocationPanel;
