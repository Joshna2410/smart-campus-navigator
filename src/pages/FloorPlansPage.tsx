import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Clock,
  Footprints,
  Layers,
  Map as MapIcon,
  Navigation,
  QrCode,
} from 'lucide-react';
import { IndoorFloorPlanViewer } from '../components/IndoorFloorPlanViewer';
import { PrototypeFooter } from '../components/PrototypeFooter';
import { useCampusData } from '../context/CampusDataContext';
import {
  ACADEMIC_BLOCK_BUILDING_ID,
  ACADEMIC_BLOCK_FLOORS,
  FloorNumber,
  INDOOR_HOTSPOTS,
  getIndoorHotspotById,
} from '../data/academicBlockFloorPlans';
import { CAMPUS_META } from '../data/campusData';
import { INDOOR_QR_ANCHOR_IDS } from '../lib/indoorPositioning';
import { computeCampusRoute, formatDistance } from '../lib/pathfinding';

export const FloorPlansPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { buildings } = useCampusData();

  const initialToParam = searchParams.get('to') || '';
  const initialAnchorParam = searchParams.get('anchor') || null;
  const initialToRoom = getIndoorHotspotById(initialToParam);
  const initialAnchorRoom = getIndoorHotspotById(initialAnchorParam || '');
  const rawFloor = Number(searchParams.get('floor'));
  const initialFloor: FloorNumber =
    initialAnchorRoom?.floor ??
    initialToRoom?.floor ??
    (rawFloor === 1 || rawFloor === 2 || rawFloor === 3 || rawFloor === 4 ? rawFloor : 1);

  const [outdoorFromId, setOutdoorFromId] = useState(
    () => searchParams.get('from') || 'hst-s'
  );
  const [selectedDestRoom, setSelectedDestRoom] = useState(() => initialToRoom ?? null);

  const academicBlock = useMemo(
    () => buildings.find((b) => b.id === ACADEMIC_BLOCK_BUILDING_ID) ?? null,
    [buildings]
  );
  const outdoorStart = useMemo(
    () => buildings.find((b) => b.id === outdoorFromId) ?? null,
    [buildings, outdoorFromId]
  );

  const outdoorRoute = useMemo(() => {
    if (!outdoorStart || !academicBlock || outdoorStart.id === academicBlock.id) return null;
    return computeCampusRoute(outdoorStart, academicBlock);
  }, [outdoorStart, academicBlock]);

  const sortedCampusLocations = useMemo(
    () => [...buildings].sort((a, b) => a.name.localeCompare(b.name)),
    [buildings]
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-14">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white py-8 px-4 sm:px-6 border-b border-white/10">
        <div className="mx-auto max-w-7xl flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300 inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              {CAMPUS_META.name} · Main Block (Academic Block)
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold">
              Indoor Floor Plans &amp; Combined Navigation
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-2xl">
              Actual photographed floor-plan boards for <strong>First, Second, Third, and Fourth Floors</strong> ({INDOOR_HOTSPOTS.length} clickable room, lab, office, washroom, stair &amp; lift pins). Ground floor plan is not available.
            </p>
          </div>
          <Link
            to={
              outdoorStart && academicBlock
                ? `/map?from=${encodeURIComponent(outdoorStart.id)}&to=${encodeURIComponent(academicBlock.id)}`
                : '/map?dest=adm'
            }
            className="self-start lg:self-auto inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 text-xs font-bold text-white transition-colors"
          >
            <MapIcon className="h-4 w-4 text-cyan-300" />
            View Outdoor Map
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 space-y-6">
        {/* Connected Outdoor → Indoor Journey Strip (strictly separated segments) */}
        <section
          aria-label="Outdoor to indoor journey connection"
          className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-5 flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 font-display text-sm font-bold">
                1
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Segment 1 · Outdoor Campus Route
                </p>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label htmlFor="outdoor-start-select" className="sr-only">
                    Outdoor starting campus location
                  </label>
                  <select
                    id="outdoor-start-select"
                    value={outdoorFromId}
                    onChange={(e) => setOutdoorFromId(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:bg-white focus:border-brand-cyan focus:outline-none"
                  >
                    {sortedCampusLocations.map((b) => (
                      <option key={b.id} value={b.id}>
                        From: {b.name} {!b.entryNodeId ? '(Path Pending)' : ''}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs font-bold text-slate-700 shrink-0 inline-flex items-center gap-1">
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-slate-400" />
                    Main Block
                  </span>
                </div>
                {outdoorStart?.id === academicBlock?.id ? (
                  <p className="text-[11px] text-slate-600">Already at VIIT Main Block — use Segment 2 below.</p>
                ) : outdoorRoute?.found ? (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5">
                      <Footprints aria-hidden="true" className="h-3 w-3" />
                      {formatDistance(outdoorRoute.totalDistanceMeters)} · ~{outdoorRoute.estimatedMinutes} min
                    </span>
                    <Link
                      to={`/map?from=${encodeURIComponent(outdoorStart!.id)}&to=${ACADEMIC_BLOCK_BUILDING_ID}`}
                      className="font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
                    >
                      <Navigation aria-hidden="true" className="h-3 w-3" />
                      Open Outdoor Route on Leaflet
                    </Link>
                  </div>
                ) : (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 inline-flex items-center gap-1">
                    <Clock aria-hidden="true" className="h-3 w-3 shrink-0" />
                    Outdoor path pending for {outdoorStart?.name ?? 'selected start'}.
                  </p>
                )}
              </div>
            </div>

            <div className="hidden lg:flex lg:col-span-1 justify-center">
              <ArrowRight aria-hidden="true" className="h-5 w-5 text-slate-300" />
            </div>

            <div className="lg:col-span-6 flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-100 text-cyan-800 font-display text-sm font-bold">
                2
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-800">
                  Segment 2 · Indoor Floor-Plan Guidance ({ACADEMIC_BLOCK_FLOORS.length} Floors)
                </p>
                <p className="text-xs text-slate-700">
                  {selectedDestRoom ? (
                    <>
                      Guiding from <strong>Teja Block Lift (Floor 1)</strong> to{' '}
                      <strong>
                        {selectedDestRoom.code} — {selectedDestRoom.name}
                      </strong>{' '}
                      (Floor {selectedDestRoom.floor}, {selectedDestRoom.wing}).
                    </>
                  ) : (
                    <>
                      Enter VIIT Main Block and select any classroom, lab, office, library (G-02), or center on the floor plan below.
                    </>
                  )}
                </p>
                <p className="text-[10.5px] text-slate-500 inline-flex items-center gap-1">
                  <Building2 aria-hidden="true" className="h-3 w-3" />
                  Outdoor GPS route and indoor 2D board guidance are kept separate for accuracy.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Actual 4-Floor Interactive Viewer (automatic source detection, destination-only) */}
        <IndoorFloorPlanViewer
          initialFloor={initialFloor}
          anchorRoomId={initialAnchorParam}
          initialDestRoomId={initialToRoom?.id}
          outdoorOriginLabel={null}
          onDestChange={(room) => setSelectedDestRoom(room)}
        />

        {/* Collapsed Admin/Demo Panel: Supported Indoor QR Anchor Deep Links */}
        <details className="rounded-2xl bg-white border border-slate-200 p-4 text-xs text-slate-700 shadow-sm">
          <summary className="cursor-pointer font-bold text-slate-900 inline-flex items-center gap-2">
            <QrCode aria-hidden="true" className="h-4 w-4 text-brand-blue" />
            Admin / Demo: Indoor QR Anchor Test Links ({INDOOR_QR_ANCHOR_IDS.length} floor anchors + room examples)
          </summary>
          <p className="mt-2 text-[11px] text-slate-600 leading-relaxed">
            Print and place QR codes for these URLs at lift lobbies, stair landings, or specific room doors. Visitors never select their starting room manually — scanning an anchor sets their current position and floor automatically.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...INDOOR_QR_ANCHOR_IDS, 'f2-a22', 'f2-g02'].map((id) => {
              const hs = getIndoorHotspotById(id);
              if (!hs) return null;
              return (
                <Link
                  key={id}
                  to={`/floor-plans?anchor=${encodeURIComponent(id)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-brand-cyan hover:bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-slate-800"
                >
                  <QrCode className="h-3 w-3 text-brand-blue" />
                  <span>
                    F{hs.floor} · {hs.code} ({hs.name})
                  </span>
                </Link>
              );
            })}
          </div>
        </details>
      </div>

      <div className="mt-14">
        <PrototypeFooter />
      </div>
    </div>
  );
};

export default FloorPlansPage;
