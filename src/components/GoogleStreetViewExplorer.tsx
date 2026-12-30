import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useCampusData } from '../context/CampusDataContext';
import { CAMPUS_META, ROUTE_NODES } from '../data/campusData';
import {
  DiscoveredStreetViewPanorama,
  MinimalStreetViewPanorama,
  StreetViewDiscoveryReport,
  StreetViewErrorInfo,
  buildCampusSamplePoints,
  describeStreetViewError,
  discoverCampusStreetViewPanoramas,
  getGoogleMapsKeyStatus,
  loadCachedDiscoveryReport,
  loadGoogleMapsJsApi,
} from '../lib/googleStreetView';

interface GoogleStreetViewExplorerProps {
  /** Optional building ID to auto-select nearest discovered panorama */
  initialBuildingId?: string | null;
  /** Optional exact Google panorama ID to open directly */
  initialPanoId?: string | null;
}

export const GoogleStreetViewExplorer: React.FC<GoogleStreetViewExplorerProps> = ({
  initialBuildingId,
  initialPanoId,
}) => {
  const { buildings } = useCampusData();
  const keyStatus = getGoogleMapsKeyStatus();
  const keyConfigured = keyStatus === 'configured';
  const viewerContainerRef = useRef<HTMLDivElement>(null);
  const panoInstanceRef = useRef<MinimalStreetViewPanorama | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [report, setReport] = useState<StreetViewDiscoveryReport | null>(() =>
    keyConfigured ? loadCachedDiscoveryReport() : null
  );
  const [discovering, setDiscovering] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; found: number }>({
    done: 0,
    total: 0,
    found: 0,
  });
  const [activePanoId, setActivePanoId] = useState<string | null>(initialPanoId ?? null);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [errorInfo, setErrorInfo] = useState<StreetViewErrorInfo | null>(null);
  const [showCoverage, setShowCoverage] = useState(true);

  const samplePointsPreview = useMemo(
    () => buildCampusSamplePoints(buildings, ROUTE_NODES),
    [buildings]
  );

  // Listen for Google Maps auth/billing failures
  useEffect(() => {
    const onAuthFailure = () => {
      setErrorInfo(describeStreetViewError('auth-failure'));
      setDiscovering(false);
      setViewerLoading(false);
    };
    window.addEventListener('viit-google-maps-auth-failure', onAuthFailure);
    return () => window.removeEventListener('viit-google-maps-auth-failure', onAuthFailure);
  }, []);

  const runDiscovery = useCallback(async () => {
    if (!keyConfigured) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setDiscovering(true);
    setErrorInfo(null);
    setProgress({ done: 0, total: samplePointsPreview.length, found: 0 });

    try {
      const result = await discoverCampusStreetViewPanoramas(buildings, ROUTE_NODES, {
        signal: controller.signal,
        onProgress: (done, total, found) => setProgress({ done, total, found }),
      });
      if (controller.signal.aborted) return;
      setReport(result);

      if (result.panoramas.length > 0) {
        if (initialPanoId && result.panoramas.some((p) => p.panoId === initialPanoId)) {
          setActivePanoId(initialPanoId);
        } else if (initialBuildingId) {
          const areaMatch = result.areaCoverage.find((a) => a.buildingId === initialBuildingId);
          setActivePanoId(areaMatch?.nearbyPanoIds[0] ?? result.panoramas[0].panoId);
        } else {
          setActivePanoId(result.panoramas[0].panoId);
        }
      }
      if (result.warnings.length > 0 && result.panoramas.length === 0) {
        const w = result.warnings[0];
        if (w.includes('OVER_QUERY_LIMIT')) {
          setErrorInfo(describeStreetViewError('quota-exceeded', w));
        } else if (w.includes('REQUEST_DENIED')) {
          setErrorInfo(describeStreetViewError('request-denied', w));
        } else {
          setErrorInfo(describeStreetViewError('unknown', w));
        }
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('Could not load Google Maps')) {
          setErrorInfo(describeStreetViewError('network-error', msg));
        } else if (msg.includes('Placeholder')) {
          setErrorInfo(describeStreetViewError('placeholder-key', msg));
        } else if (msg.includes('Missing')) {
          setErrorInfo(describeStreetViewError('missing-key', msg));
        } else {
          setErrorInfo(describeStreetViewError('unknown', msg));
        }
      }
    } finally {
      if (!controller.signal.aborted) setDiscovering(false);
    }
  }, [keyConfigured, buildings, samplePointsPreview.length, initialBuildingId, initialPanoId]);

  // Run discovery once automatically when API key is configured and no cached report exists
  useEffect(() => {
    if (!keyConfigured) return;
    if (!report) {
      void runDiscovery();
    } else if (initialPanoId && report.panoramas.some((p) => p.panoId === initialPanoId)) {
      setActivePanoId(initialPanoId);
    } else if (initialBuildingId) {
      const areaMatch = report.areaCoverage.find((a) => a.buildingId === initialBuildingId);
      if (areaMatch?.nearbyPanoIds[0]) {
        setActivePanoId(areaMatch.nearbyPanoIds[0]);
      } else if (!activePanoId && report.panoramas[0]) {
        setActivePanoId(report.panoramas[0].panoId);
      }
    } else if (!activePanoId && report.panoramas[0]) {
      setActivePanoId(report.panoramas[0].panoId);
    }
    return () => {
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyConfigured, initialBuildingId, initialPanoId]);

  // Mount / update official interactive StreetViewPanorama
  useEffect(() => {
    if (!keyConfigured || !activePanoId || !viewerContainerRef.current) return;
    let cancelled = false;
    setViewerLoading(true);

    loadGoogleMapsJsApi()
      .then((gm) => {
        if (cancelled || !viewerContainerRef.current) return;
        if (!panoInstanceRef.current) {
          panoInstanceRef.current = new gm.maps.StreetViewPanorama(viewerContainerRef.current, {
            pano: activePanoId,
            pov: { heading: 0, pitch: 0 },
            zoom: 1,
            addressControl: true,
            linksControl: true,
            panControl: true,
            zoomControl: true,
            fullscreenControl: true,
            motionTracking: false,
            enableCloseButton: false,
            visible: true,
          });
        } else {
          panoInstanceRef.current.setPano(activePanoId);
          panoInstanceRef.current.setVisible(true);
        }
        setViewerLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setViewerLoading(false);
        setErrorInfo(
          describeStreetViewError(
            'network-error',
            err instanceof Error ? err.message : 'Unable to initialize Google Street View viewer.'
          )
        );
      });

    return () => {
      cancelled = true;
    };
  }, [keyConfigured, activePanoId]);

  const activeIndex = useMemo(() => {
    if (!report || !activePanoId) return -1;
    return report.panoramas.findIndex((p) => p.panoId === activePanoId);
  }, [report, activePanoId]);

  const activePano: DiscoveredStreetViewPanorama | null =
    report && activeIndex >= 0 ? report.panoramas[activeIndex] : null;

  const groupedPanoramas = useMemo(() => {
    if (!report) return [];
    const map = new Map<string, { buildingId: string; buildingName: string; items: DiscoveredStreetViewPanorama[] }>();
    for (const p of report.panoramas) {
      const existing = map.get(p.associatedBuildingId);
      if (existing) existing.items.push(p);
      else
        map.set(p.associatedBuildingId, {
          buildingId: p.associatedBuildingId,
          buildingName: p.associatedBuildingName,
          items: [p],
        });
    }
    return Array.from(map.values()).sort((a, b) => a.buildingName.localeCompare(b.buildingName));
  }, [report]);

  const handleExportMetadata = () => {
    if (!report) return;
    // Exports text metadata ONLY (panoId, lat, lng, coverage) — never Street View imagery.
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `viit-streetview-metadata-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrev = () => {
    if (!report || report.panoramas.length === 0) return;
    const prevIdx = (activeIndex - 1 + report.panoramas.length) % report.panoramas.length;
    setActivePanoId(report.panoramas[prevIdx].panoId);
  };

  const handleNext = () => {
    if (!report || report.panoramas.length === 0) return;
    const nextIdx = (activeIndex + 1) % report.panoramas.length;
    setActivePanoId(report.panoramas[nextIdx].panoId);
  };

  const selectedAreaCoverage = useMemo(() => {
    if (!report || !initialBuildingId) return null;
    return report.areaCoverage.find((a) => a.buildingId === initialBuildingId) ?? null;
  }, [report, initialBuildingId]);

  return (
    <section
      id="google-street-view-explorer"
      aria-label="Explore VIIT in 360° — Google Street View"
      className="space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-800">
            <Camera aria-hidden="true" className="h-3 w-3" />
            Official Google Maps Platform · Street View
          </span>
          <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Explore VIIT in 360°
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-2xl">
            Live interactive Google Street View panoramas discovered across {CAMPUS_META.name} roads and landmarks (separate from our locally supplied simulated previews).
          </p>
        </div>

        {keyConfigured && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void runDiscovery()}
              disabled={discovering}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-navy-900 hover:bg-brand-blue disabled:opacity-55 px-3.5 py-2 text-xs font-bold text-white transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${discovering ? 'animate-spin' : ''}`} />
              {discovering ? 'Scanning Campus…' : 'Re-scan Street View'}
            </button>
            {report && (
              <button
                type="button"
                onClick={handleExportMetadata}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 hover:border-brand-cyan px-3.5 py-2 text-xs font-bold text-slate-800 transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-brand-blue" />
                Metadata JSON
              </button>
            )}
          </div>
        )}
      </div>

      {/* Case 1: API Key Not Yet Configured */}
      {!keyConfigured ? (
        <div className="rounded-3xl bg-white border border-amber-300 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
              <KeyRound className="h-5 w-5" />
            </span>
            <div className="space-y-1.5">
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                {keyStatus === 'placeholder'
                  ? 'Placeholder Google Maps API Key Detected'
                  : 'Google Maps API Key Required for Live Street View Discovery'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {keyStatus === 'placeholder' ? (
                  <>
                    Your <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">VITE_GOOGLE_MAPS_API_KEY</code> currently holds a placeholder value. Replace it with your real Google Cloud key and restart the dev server.
                  </>
                ) : (
                  <>
                    No <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">VITE_GOOGLE_MAPS_API_KEY</code> is configured in this workspace yet. To comply with Google Maps Platform licensing and avoid inventing fake panorama IDs, live Street View discovery runs only with your official key.
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
              <p className="font-bold text-slate-900">1. Enable API</p>
              <p className="text-slate-600">
                In Google Cloud Console, enable <strong>Maps JavaScript API</strong> (with billing attached).
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
              <p className="font-bold text-slate-900">2. Configure Environment</p>
              <p className="text-slate-600">
                Create <code className="font-mono bg-white px-1 rounded">.env</code> from <code className="font-mono bg-white px-1 rounded">.env.example</code> and set <code className="font-mono bg-white px-1 rounded">VITE_GOOGLE_MAPS_API_KEY=...</code>.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
              <p className="font-bold text-slate-900">3. Restrict Key</p>
              <p className="text-slate-600">
                Add HTTP referrer restrictions (<code className="font-mono">http://localhost:*/*</code> and your deployed domain) before publishing.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-blue-950">
            <span className="inline-flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-blue shrink-0 mt-0.5" />
              <span>
                Once configured, this page will automatically query <strong>{samplePointsPreview.length}</strong> campus landmarks &amp; road nodes using the official <code className="font-mono">StreetViewService</code>, deduplicate returned panorama IDs, and report exact covered vs. uncovered areas. Zero Street View imagery is downloaded or stored.
              </span>
            </span>
            <a
              href="https://developers.google.com/maps/documentation/javascript/streetview"
              target="_blank"
              rel="noreferrer"
              className="shrink-0 inline-flex items-center gap-1 font-bold text-brand-blue hover:underline"
            >
              Google Docs
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Discovery Progress / Error Notices */}
          {discovering && (
            <div className="rounded-2xl bg-blue-50 border border-blue-200 px-4 py-3 flex items-center gap-3 text-xs text-blue-950">
              <Loader2 className="h-4 w-4 text-brand-blue animate-spin shrink-0" />
              <div className="flex-1 space-y-1">
                <p className="font-bold">
                  Querying official Google Street View Service ({progress.done}/{progress.total} campus points · {progress.found} unique panoramas found)
                </p>
                <div className="h-1.5 rounded-full bg-blue-100 overflow-hidden">
                  <div
                    className="h-full bg-brand-blue transition-all duration-300"
                    style={{
                      width: `${progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {errorInfo && (
            <div role="alert" className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3.5 space-y-2 text-xs text-amber-950">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{errorInfo.title}</p>
                  <p className="mt-0.5 text-amber-900">{errorInfo.message}</p>
                </div>
              </div>
              <ul className="list-disc pl-6 space-y-1 text-[11px] text-amber-900">
                {errorInfo.checklist.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {selectedAreaCoverage && !selectedAreaCoverage.hasCoverage && !discovering && (
            <div className="rounded-2xl bg-slate-100 border border-slate-300 px-4 py-2.5 text-xs text-slate-800">
              <strong>No Google Street View coverage within 120m of {selectedAreaCoverage.buildingName}.</strong> Showing another available VIIT panorama instead.
            </div>
          )}

          {/* Main Interactive Split Layout */}
          {report && report.panoramas.length === 0 && !discovering ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-2">
              <Camera className="h-8 w-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-900">No Google Street View panoramas returned</p>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Google&apos;s Street View Service scanned {report.sampledPointsCount} campus sample points and found 0 panoramas. Try re-scanning or verify your API key permissions.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Interactive Google Street View Viewport */}
              <div className="lg:col-span-8 space-y-3">
                <div className="relative h-[380px] sm:h-[480px] w-full rounded-3xl overflow-hidden border border-slate-200 bg-navy-950 shadow-glass-lg">
                  <div ref={viewerContainerRef} className="h-full w-full" />
                  {(viewerLoading || (discovering && !activePanoId)) && (
                    <div className="absolute inset-0 bg-navy-950/70 flex flex-col items-center justify-center gap-2 text-white text-xs font-semibold backdrop-blur-sm">
                      <Loader2 className="h-6 w-6 text-cyan-300 animate-spin" />
                      <span>Loading official Google Street View panorama…</span>
                    </div>
                  )}
                </div>

                {/* Active Panorama Metadata & Prev/Next Bar */}
                {activePano && (
                  <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                          Near {activePano.associatedBuildingName} · {activePano.distanceToBuildingMeters}m away
                        </p>
                        <h3 className="font-display text-base font-bold text-slate-900 truncate">
                          {activePano.description}
                        </h3>
                        <p className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">
                          ID: {activePano.panoId} · {activePano.lat.toFixed(5)}, {activePano.lng.toFixed(5)}
                          {activePano.imageDate ? ` · Captured ${activePano.imageDate}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handlePrev}
                          aria-label="Previous panorama"
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="text-xs font-mono font-bold text-slate-700">
                          {activeIndex + 1}/{report?.panoramas.length ?? 0}
                        </span>
                        <button
                          type="button"
                          onClick={handleNext}
                          aria-label="Next panorama"
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                      <span className="text-slate-500">
                        Attribution: <strong className="text-slate-700">{activePano.copyright}</strong>
                      </span>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/map?dest=${encodeURIComponent(activePano.associatedBuildingId)}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-1.5 font-bold text-slate-800"
                        >
                          <MapIcon className="h-3.5 w-3.5 text-brand-blue" />
                          View on Map
                        </Link>
                        <Link
                          to={`/map?from=hst-s&to=${encodeURIComponent(activePano.associatedBuildingId)}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-brand-blue hover:brightness-105 px-3 py-1.5 font-bold text-white"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Route Here
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Grouped Viewpoints Sidebar */}
              <aside className="lg:col-span-4 rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col max-h-[580px]">
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Discovered Viewpoints ({report?.uniquePanoramasCount ?? 0})
                    </h3>
                    <p className="text-[10.5px] text-slate-500">
                      Grouped by nearest campus landmark
                    </p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {groupedPanoramas.map((group) => (
                    <div key={group.buildingId} className="space-y-1.5">
                      <p className="px-1 text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {group.buildingName} ({group.items.length})
                      </p>
                      {group.items.map((p, idx) => {
                        const active = p.panoId === activePanoId;
                        return (
                          <button
                            key={p.panoId}
                            type="button"
                            onClick={() => setActivePanoId(p.panoId)}
                            className={`w-full text-left rounded-xl border px-3 py-2 text-xs transition-all ${
                              active
                                ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-500/15'
                                : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                            }`}
                          >
                            <p className="font-bold text-slate-900 truncate">
                              {group.buildingName} · View {idx + 1}
                            </p>
                            <p className="text-[10.5px] text-slate-600 truncate">
                              {p.distanceToBuildingMeters}m away
                              {p.imageDate ? ` · ${p.imageDate}` : ''}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </aside>
            </div>
          )}

          {/* Coverage Summary (Covered vs No Coverage) */}
          {report && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Street View Coverage Report ({report.coveredAreaIds.length}/{report.areaCoverage.length} campus locations covered within 120m)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCoverage((v) => !v)}
                  className="text-xs font-bold text-brand-blue hover:underline"
                >
                  {showCoverage ? 'Hide details' : 'Show details'}
                </button>
              </div>
              {showCoverage && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                  {report.areaCoverage.map((a) => (
                    <div
                      key={a.buildingId}
                      className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                        a.hasCoverage
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <span className="truncate font-semibold">{a.buildingName}</span>
                      {a.hasCoverage ? (
                        <span className="shrink-0 inline-flex items-center gap-1 font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {a.nearbyPanoIds.length}
                        </span>
                      ) : (
                        <span className="shrink-0 text-[10px] font-bold text-slate-500">None</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default GoogleStreetViewExplorer;
