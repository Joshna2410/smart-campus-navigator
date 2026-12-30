import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  Building2,
  DoorOpen,
  FlaskConical,
  Footprints,
  GraduationCap,
  Info,
  Loader2,
  MapPin,
  Navigation,
  QrCode,
  RefreshCw,
  RotateCcw,
  Route,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCampusData } from '../context/CampusDataContext';
import {
  ACADEMIC_BLOCK_FLOORS,
  FloorNumber,
  INDOOR_HOTSPOTS,
  INDOOR_TYPE_META,
  IndoorHotspot,
  IndoorHotspotType,
  getFloorPlanMeta,
  getIndoorHotspotById,
} from '../data/academicBlockFloorPlans';
import { IndoorRouteResult, computeIndoorRoute } from '../lib/indoorPathfinding';
import {
  AutoIndoorSourceResult,
  UNDETECTED_INDOOR_MESSAGE,
  clearSessionIndoorAnchor,
  detectAutomaticIndoorSource,
} from '../lib/indoorPositioning';

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.35;

function getHotspotIcon(type: IndoorHotspotType) {
  switch (type) {
    case 'classroom':
      return GraduationCap;
    case 'lab':
      return FlaskConical;
    case 'library':
      return BookOpen;
    case 'office':
      return Building2;
    case 'washroom':
      return DoorOpen;
    case 'stairs':
      return Footprints;
    case 'lift':
      return ArrowUpDown;
    default:
      return Building2;
  }
}

interface IndoorFloorPlanViewerProps {
  initialFloor?: FloorNumber;
  /** Verified transition anchor passed automatically from Unified Outdoor → Indoor navigation */
  initialStartRoomId?: string;
  /** Scanned indoor QR anchor ID from `?anchor=<hotspotId>` */
  anchorRoomId?: string | null;
  initialDestRoomId?: string;
  /** Optional active outdoor building context for unified outdoor → indoor transition */
  outdoorOriginLabel?: string | null;
  onFloorChange?: (floor: FloorNumber) => void;
  onDestChange?: (room: IndoorHotspot | null) => void;
}

export const IndoorFloorPlanViewer: React.FC<IndoorFloorPlanViewerProps> = ({
  initialFloor = 1,
  initialStartRoomId,
  anchorRoomId,
  initialDestRoomId,
  outdoorOriginLabel,
  onFloorChange,
  onDestChange,
}) => {
  const { buildings } = useCampusData();
  const stageRef = useRef<HTMLDivElement>(null);
  const [floor, setFloor] = useState<FloorNumber>(initialFloor);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<IndoorHotspotType | 'all'>('all');
  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    initialDestRoomId || anchorRoomId || ''
  );
  const [startRoomId, setStartRoomId] = useState<string>('');
  const [destRoomId, setDestRoomId] = useState<string>(initialDestRoomId || '');
  const [liftOnly, setLiftOnly] = useState(false);
  const [showAllPins, setShowAllPins] = useState(true);

  const [detecting, setDetecting] = useState(false);
  const [autoSource, setAutoSource] = useState<AutoIndoorSourceResult | null>(null);

  const centerOnHotspot = useCallback((hs: IndoorHotspot) => {
    const el = stageRef.current;
    const z = 1.75;
    setZoom(z);
    if (!el) return;
    const w = el.clientWidth || 800;
    const h = el.clientHeight || 600;
    const desiredX = ((50 - hs.x) / 100) * w * z;
    const desiredY = ((50 - hs.y) / 100) * h * z;
    const maxX = ((z - 1) * w) / 2;
    const maxY = ((z - 1) * h) / 2;
    setPan({
      x: Math.max(-maxX, Math.min(maxX, desiredX)),
      y: Math.max(-maxY, Math.min(maxY, desiredY)),
    });
  }, []);

  const runAutoDetect = useCallback(
    async (tryGps: boolean) => {
      setDetecting(true);
      const res = await detectAutomaticIndoorSource({
        buildings,
        urlAnchorId: anchorRoomId,
        transitionHotspotId: outdoorOriginLabel ? initialStartRoomId : null,
        tryGps,
      });
      setDetecting(false);
      setAutoSource(res);

      if (res.status === 'detected' && res.anchor) {
        setStartRoomId(res.anchor.hotspot.id);
        setSelectedRoomId((prev) => prev || res.anchor!.hotspot.id);
        setFloor(res.anchor.floor);
        onFloorChange?.(res.anchor.floor);
        // Center viewport on detected room/anchor only when no destination overrides it yet
        if (!destRoomId) {
          centerOnHotspot(res.anchor.hotspot);
        }
      } else {
        setStartRoomId('');
      }
    },
    [buildings, anchorRoomId, outdoorOriginLabel, initialStartRoomId, onFloorChange, destRoomId, centerOnHotspot]
  );

  // Automatic source detection on mount and whenever a new QR anchor is scanned
  useEffect(() => {
    void runAutoDetect(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchorRoomId, outdoorOriginLabel, initialStartRoomId]);

  useEffect(() => {
    setFloor(initialFloor);
  }, [initialFloor]);

  useEffect(() => {
    if (initialDestRoomId) {
      const target = getIndoorHotspotById(initialDestRoomId);
      if (target) {
        setDestRoomId(target.id);
        setSelectedRoomId(target.id);
        setFloor(target.floor);
      }
    }
  }, [initialDestRoomId]);

  const floorMeta = useMemo(() => getFloorPlanMeta(floor), [floor]);

  const floorHotspots = useMemo(
    () =>
      INDOOR_HOTSPOTS.filter((h) => h.floor === floor).filter((h) =>
        typeFilter === 'all' ? true : h.type === typeFilter
      ),
    [floor, typeFilter]
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INDOOR_HOTSPOTS.filter((h) => {
      if (typeFilter !== 'all' && h.type !== typeFilter) return false;
      if (!q) return h.floor === floor;
      return (
        h.code.toLowerCase().includes(q) ||
        h.name.toLowerCase().includes(q) ||
        h.wing.toLowerCase().includes(q) ||
        (h.description?.toLowerCase().includes(q) ?? false) ||
        INDOOR_TYPE_META[h.type].label.toLowerCase().includes(q)
      );
    });
  }, [query, typeFilter, floor]);

  const selectedRoom = useMemo(
    () => getIndoorHotspotById(selectedRoomId) ?? null,
    [selectedRoomId]
  );

  const indoorRoute: IndoorRouteResult | null = useMemo(() => {
    const s = getIndoorHotspotById(startRoomId);
    const e = getIndoorHotspotById(destRoomId);
    if (!s || !e) return null;
    return computeIndoorRoute(s, e, { liftOnly });
  }, [startRoomId, destRoomId, liftOnly]);

  const activeFloorSegments = useMemo(
    () => indoorRoute?.floorSegments.filter((seg) => seg.floor === floor) ?? [],
    [indoorRoute, floor]
  );

  const switchFloor = useCallback(
    (next: FloorNumber) => {
      setFloor(next);
      onFloorChange?.(next);
    },
    [onFloorChange]
  );

  const clampPan = useCallback((nx: number, ny: number, z: number) => {
    const el = stageRef.current;
    if (!el || z <= 1) return { x: 0, y: 0 };
    const maxX = ((z - 1) * el.clientWidth) / 2;
    const maxY = ((z - 1) * el.clientHeight) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  }, []);

  const handleZoom = useCallback(
    (delta: number) => {
      setZoom((prev) => {
        const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prev + delta).toFixed(2))));
        setPan((p) => clampPan(p.x, p.y, next));
        return next;
      });
    },
    [clampPan]
  );

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1 || (e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    setPan(
      clampPan(
        dragRef.current.originX + (e.clientX - dragRef.current.startX),
        dragRef.current.originY + (e.clientY - dragRef.current.startY),
        zoom
      )
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      setIsDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey && zoom === 1) return;
    e.preventDefault();
    handleZoom(e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP);
  };

  const handleSelectRoom = (room: IndoorHotspot) => {
    setSelectedRoomId(room.id);
    if (room.floor !== floor) {
      switchFloor(room.floor);
    }
    onDestChange?.(room);
  };

  const handleNavigateToRoom = (room: IndoorHotspot) => {
    setSelectedRoomId(room.id);
    setDestRoomId(room.id);
    if (room.floor !== floor) {
      switchFloor(room.floor);
    }
    onDestChange?.(room);
  };

  const sortedAllRooms = useMemo(
    () =>
      [...INDOOR_HOTSPOTS].sort((a, b) =>
        a.floor !== b.floor ? a.floor - b.floor : a.code.localeCompare(b.code)
      ),
    []
  );

  return (
    <div className="space-y-4">
      {/* Floor Selector Strip (First–Fourth only; NO ground floor) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Select Academic Block floor"
          className="flex flex-wrap items-center gap-1.5"
        >
          {ACADEMIC_BLOCK_FLOORS.map((f) => {
            const active = f.floor === floor;
            const hasRouteOnFloor = indoorRoute?.floorSegments.some((s) => s.floor === f.floor);
            return (
              <button
                key={f.floor}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchFloor(f.floor)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition-all ${
                  active
                    ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-brand-cyan'
                }`}
              >
                <span>{f.shortLabel}</span>
                {hasRouteOnFloor && (
                  <span
                    className={`h-2 w-2 rounded-full ${active ? 'bg-cyan-400' : 'bg-brand-cyan'}`}
                    title="Active indoor route passes through this floor"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => setShowAllPins((v) => !v)}
            aria-pressed={showAllPins}
            className={`min-h-[36px] rounded-xl border px-3 py-1.5 font-semibold transition-colors ${
              showAllPins
                ? 'bg-cyan-50 border-cyan-300 text-cyan-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showAllPins ? 'Showing All Room Pins' : 'Show All Room Pins'}
          </button>
          <span className="text-slate-500 font-medium">
            No ground floor plan available
          </span>
        </div>
      </div>

      {/* Main Split Grid: Floor Plan (8 cols) + Controls/Search/Route (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Floor Plan Canvas (exact 4:3 aspect ratio matching 1280×960 photos) */}
        <div className="lg:col-span-8 space-y-2.5">
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            role="application"
            aria-label={`VIIT Main Block ${floorMeta.label} actual floor plan with interactive room hotspots`}
            className={`relative w-full aspect-[4/3] rounded-3xl overflow-hidden border border-slate-200 bg-slate-100 shadow-glass-lg select-none ${
              zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
            }`}
          >
            <div
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
              className={`relative h-full w-full ${
                isDragging ? '' : 'transition-transform duration-200 ease-out'
              }`}
            >
              <img
                src={floorMeta.imageUrl}
                alt={`VIIT Main Block ${floorMeta.label} actual floor-plan board photograph`}
                draggable={false}
                className="h-full w-full object-contain pointer-events-none"
              />

              {/* Indoor Route SVG Overlay (strictly for the currently selected floor) */}
              {activeFloorSegments.length > 0 && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full z-10"
                  aria-hidden="true"
                >
                  {activeFloorSegments.map((seg, idx) => {
                    const pts = seg.points.map((p) => `${p.x},${p.y}`).join(' ');
                    return (
                      <g key={`${seg.floor}-${idx}`}>
                        <polyline
                          points={pts}
                          fill="none"
                          stroke="#0a1628"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity="0.75"
                        />
                        <polyline
                          points={pts}
                          fill="none"
                          stroke="#22d3ee"
                          strokeWidth="0.65"
                          strokeDasharray="1.6 1.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="animated-route-line"
                        />
                      </g>
                    );
                  })}
                </svg>
              )}

              {/* Interactive Room / Lab / Washroom / Stair / Lift Hotspots */}
              {floorHotspots.map((hs) => {
                const meta = INDOOR_TYPE_META[hs.type];
                const isSelected = hs.id === selectedRoomId;
                const isStart = hs.id === startRoomId && Boolean(destRoomId);
                const isDest = hs.id === destRoomId;
                const isVertical = hs.type === 'lift' || hs.type === 'stairs';

                if (!showAllPins && !isSelected && !isStart && !isDest && !isVertical) {
                  return null;
                }

                const bg = isDest
                  ? '#0891b2'
                  : isStart
                    ? '#059669'
                    : isSelected
                      ? '#0f2140'
                      : meta.color;

                const sizeClass = isDest || isStart || isSelected ? 'h-7 w-7 sm:h-8 sm:w-8' : 'h-4 w-4 sm:h-5 sm:w-5';
                const HsIcon = getHotspotIcon(hs.type);

                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectRoom(hs);
                    }}
                    title={`${hs.code} — ${hs.name} (${hs.wing})`}
                    aria-label={`${hs.code}, ${hs.name}, ${meta.label}, ${hs.wing}, Floor ${hs.floor}`}
                    aria-pressed={isSelected}
                    style={{
                      left: `${hs.x}%`,
                      top: `${hs.y}%`,
                      backgroundColor: bg,
                      transform: `translate(-50%, -50%) scale(${1 / Math.max(1, zoom * 0.55 + 0.45)})`,
                    }}
                    className={`group absolute flex items-center justify-center rounded-full border-2 border-white shadow-md transition-transform focus:outline-none focus:ring-2 focus:ring-cyan-400 ${sizeClass} ${
                      isDest || isStart || isSelected ? 'z-30 ring-4 ring-cyan-400/45' : isVertical ? 'z-20' : 'z-10 hover:scale-125 hover:z-30'
                    }`}
                  >
                    {(isDest || isStart || isSelected) && (
                      <span
                        className="marker-pulse-ring absolute -inset-1.5 rounded-full"
                        style={{ backgroundColor: bg }}
                      />
                    )}
                    <HsIcon
                      aria-hidden="true"
                      className={`relative text-white ${
                        isDest || isStart || isSelected ? 'h-3.5 w-3.5 sm:h-4 sm:w-4' : 'h-2.5 w-2.5'
                      }`}
                    />
                    {(isSelected || isStart || isDest) && (
                      <span
                        className={`pointer-events-none absolute whitespace-nowrap rounded-lg px-2 py-0.5 text-[9.5px] sm:text-[10.5px] font-bold text-white shadow-lg border ${
                          isStart
                            ? 'bg-emerald-700 border-emerald-300'
                            : isDest
                              ? 'bg-cyan-700 border-cyan-200'
                              : 'bg-navy-950/95 border-cyan-400/60'
                        } ${hs.y < 24 ? 'top-full mt-1.5' : 'bottom-full mb-1.5'} ${
                          hs.x < 18
                            ? 'left-0'
                            : hs.x > 82
                              ? 'right-0'
                              : 'left-1/2 -translate-x-1/2'
                        }`}
                      >
                        {isStart ? 'A · ' : isDest ? 'B · ' : ''}
                        {hs.code} {hs.name}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Top-Left Label Badge */}
            <div className="pointer-events-none absolute top-3 left-3 z-40 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-navy-950/85 border border-white/20 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                {floorMeta.label} · {floorHotspots.length} pins
              </span>
              {zoom > 1 && (
                <span className="rounded-full bg-navy-950/85 border border-cyan-400/40 px-2 py-1 text-[10px] font-mono font-bold text-cyan-200 backdrop-blur-md">
                  {zoom.toFixed(1)}× · Drag to pan
                </span>
              )}
            </div>

            {/* Zoom Controls */}
            <div
              className="absolute top-3 right-3 z-40 flex flex-col gap-1.5"
              role="group"
              aria-label="Floor plan zoom controls"
            >
              <button
                type="button"
                onClick={() => handleZoom(ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in floor plan"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-950/85 border border-white/20 text-white hover:bg-cyan-500 hover:text-navy-950 disabled:opacity-40 shadow-md backdrop-blur-md transition-colors"
              >
                <ZoomIn aria-hidden="true" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleZoom(-ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out floor plan"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-950/85 border border-white/20 text-white hover:bg-cyan-500 hover:text-navy-950 disabled:opacity-40 shadow-md backdrop-blur-md transition-colors"
              >
                <ZoomOut aria-hidden="true" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Reset floor plan zoom and position"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-950/85 border border-white/20 text-white hover:bg-cyan-500 hover:text-navy-950 shadow-md backdrop-blur-md transition-colors"
              >
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Caption / Source Accuracy Notice */}
          <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-[11px] text-slate-600 flex items-start gap-2">
            <Info aria-hidden="true" className="h-3.5 w-3.5 text-brand-blue shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-slate-900">{floorMeta.label} Board Photo</strong> ({floorMeta.width}×{floorMeta.height}, standard 2D plan — not a 360° panorama). {floorMeta.notes}
            </p>
          </div>
        </div>

        {/* Right Panel: Indoor Route Planner + Room Search + Selected Room Card */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Indoor Multi-Floor Route Planner */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-navy-950 text-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold inline-flex items-center gap-1.5">
                  <Route aria-hidden="true" className="h-4 w-4 text-cyan-300" />
                  Indoor Route Planner
                </h2>
                <label className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-cyan-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={liftOnly}
                    onChange={(e) => setLiftOnly(e.target.checked)}
                    className="rounded border-white/30 accent-cyan-400"
                  />
                  Lift only
                </label>
              </div>

              {outdoorOriginLabel && (
                <p className="text-[10.5px] text-emerald-200 bg-emerald-500/15 border border-emerald-400/30 rounded-lg px-2.5 py-1.5">
                  Unified route · Entered Main Block from <strong>{outdoorOriginLabel}</strong>
                </p>
              )}

              {/* Automatic Source Status (NO manual source dropdown for visitors) */}
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl border px-3 py-2.5 text-[11px] space-y-1.5 ${
                  detecting
                    ? 'bg-white/10 border-white/20 text-slate-100'
                    : autoSource?.status === 'detected'
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-50'
                      : 'bg-amber-500/15 border-amber-400/40 text-amber-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    {detecting ? (
                      <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin shrink-0 mt-0.5 text-cyan-300" />
                    ) : autoSource?.status === 'detected' ? (
                      <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-300" />
                    ) : (
                      <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-300" />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-bold leading-snug">
                        {detecting
                          ? 'Detecting your current location…'
                          : autoSource?.headline ?? 'Current location not detected'}
                      </p>
                      {!detecting && (
                        <p className="text-[10px] opacity-90 leading-snug">
                          {autoSource?.message ?? UNDETECTED_INDOOR_MESSAGE}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void runAutoDetect(true)}
                    disabled={detecting}
                    aria-label="Refresh automatic location"
                    title="Refresh location"
                    className="shrink-0 flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 hover:bg-white/25 text-white disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${detecting ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {!detecting && autoSource?.status === 'detected' && autoSource.anchor?.method !== 'outdoor-transition' && (
                  <div className="flex items-center justify-between gap-2 text-[10px] pt-0.5 border-t border-white/15">
                    <span className="inline-flex items-center gap-1 text-emerald-200 font-semibold">
                      <QrCode className="h-3 w-3" />
                      {autoSource.anchor?.precision === 'room-anchor' ? 'Room QR Anchor' : 'Floor Junction QR'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        clearSessionIndoorAnchor();
                        void runAutoDetect(false);
                      }}
                      className="underline text-slate-200 hover:text-white font-semibold"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {!detecting && autoSource?.status !== 'detected' && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => void runAutoDetect(true)}
                      className="rounded-lg bg-amber-400 hover:bg-amber-300 text-navy-950 px-2.5 py-1 text-[10px] font-bold transition-colors"
                    >
                      Retry Detection
                    </button>
                    <span className="text-[9.5px] opacity-80">
                      GPS identifies buildings only; scan a floor QR code for exact indoor starts.
                    </span>
                  </div>
                )}
              </div>

              {/* Destination-Only Selection */}
              <div>
                <label htmlFor="indoor-dest" className="block text-[10px] font-bold uppercase tracking-wider text-cyan-200 mb-1">
                  Where do you want to go?
                </label>
                <select
                  id="indoor-dest"
                  value={destRoomId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setDestRoomId(id);
                    const room = getIndoorHotspotById(id);
                    if (room) {
                      setSelectedRoomId(room.id);
                      switchFloor(room.floor);
                      onDestChange?.(room);
                    } else {
                      onDestChange?.(null);
                    }
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-white/10 border border-white/20 px-2.5 py-2 text-xs font-medium text-white focus:outline-none focus:border-cyan-400 [&>option]:text-slate-900"
                >
                  <option value="">Select destination room...</option>
                  {sortedAllRooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      F{r.floor}: {r.code} — {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {destRoomId && !startRoomId && (
              <div className="p-3 text-xs text-amber-900 bg-amber-50 border-t border-amber-200 leading-snug">
                Destination selected. Route will calculate automatically once your current indoor location is detected via a QR code anchor.
              </div>
            )}

            {indoorRoute && (
              <div className="p-3 space-y-2 max-h-60 overflow-y-auto">
                {!indoorRoute.found ? (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                    {indoorRoute.error}
                  </p>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-600">
                      <span>
                        F{indoorRoute.start.floor} → F{indoorRoute.end.floor}
                        {indoorRoute.usesVertical ? ' · Multi-floor' : ' · Same floor'}
                      </span>
                      <span>{indoorRoute.steps.length} steps</span>
                    </div>
                    <ol className="space-y-1.5">
                      {indoorRoute.steps.map((st) => {
                        const isFloorSwitch = st.kind === 'lift' || st.kind === 'stairs';
                        return (
                          <li key={st.index}>
                            <button
                              type="button"
                              onClick={() => switchFloor(st.targetFloor ?? st.floor)}
                              className={`w-full text-left rounded-xl border p-2 transition-colors ${
                                isFloorSwitch
                                  ? 'bg-amber-50 border-amber-300 hover:bg-amber-100'
                                  : st.floor === floor
                                    ? 'bg-blue-50/70 border-blue-200 hover:bg-blue-100/70'
                                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-[11px] font-bold text-slate-900 leading-snug">
                                  {st.instruction}
                                </p>
                                <span className="shrink-0 rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-600">
                                  F{st.floor}
                                  {st.targetFloor ? `→F${st.targetFloor}` : ''}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-600 mt-0.5">{st.detail}</p>
                              {st.targetFloor && (
                                <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-brand-blue">
                                  Switch to Floor {st.targetFloor}
                                  <ArrowRight aria-hidden="true" className="h-3 w-3" />
                                </p>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Selected Room Card */}
          {selectedRoom && (
            <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${INDOOR_TYPE_META[selectedRoom.type].bgSoft} ${INDOOR_TYPE_META[selectedRoom.type].text} ${INDOOR_TYPE_META[selectedRoom.type].border}`}
                  >
                    Floor {selectedRoom.floor} · {INDOOR_TYPE_META[selectedRoom.type].label}
                  </span>
                  <h3 className="mt-1 font-display text-base font-bold text-slate-900 leading-tight">
                    {selectedRoom.code} — {selectedRoom.name}
                  </h3>
                  <p className="text-[11px] font-medium text-slate-500">{selectedRoom.wing}</p>
                </div>
              </div>
              {selectedRoom.description && (
                <p className="text-[11.5px] text-slate-600 leading-relaxed">
                  {selectedRoom.description}
                </p>
              )}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleNavigateToRoom(selectedRoom)}
                  className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan py-2 text-xs font-bold text-white shadow-sm hover:brightness-105 transition-all"
                >
                  <Navigation aria-hidden="true" className="h-3.5 w-3.5" />
                  {startRoomId ? 'Route Here' : 'Select Destination'}
                </button>
              </div>
            </div>
          )}

          {/* Room Search & Type Filter */}
          <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm space-y-2.5">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any room across all 4 floors..."
                aria-label="Search rooms across all four floors"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-brand-cyan focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                aria-pressed={typeFilter === 'all'}
                className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                  typeFilter === 'all'
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All
              </button>
              {(Object.keys(INDOOR_TYPE_META) as IndoorHotspotType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(typeFilter === t ? 'all' : t)}
                  aria-pressed={typeFilter === t}
                  className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                    typeFilter === t
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-brand-cyan'
                  }`}
                >
                  {INDOOR_TYPE_META[t].label.split(' ')[0]}
                </button>
              ))}
            </div>

            <ul className="max-h-60 overflow-y-auto divide-y divide-slate-100 pr-1">
              {searchResults.length === 0 ? (
                <li className="py-6 text-center text-xs text-slate-500">No rooms match your search.</li>
              ) : (
                searchResults.map((r) => {
                  const meta = INDOOR_TYPE_META[r.type];
                  const active = r.id === selectedRoomId;
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectRoom(r)}
                        className={`w-full flex items-center justify-between gap-2 py-2 px-1.5 text-left rounded-lg transition-colors ${
                          active ? 'bg-blue-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {r.code} — {r.name}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            F{r.floor} · {r.wing} · {meta.label}
                          </p>
                        </div>
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.color }}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
