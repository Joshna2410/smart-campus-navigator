import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  BookOpen,
  Building2,
  Check,
  Compass,
  Copy,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  Image as ImageIcon,
  Info,
  Map as MapIcon,
  MapPin,
  Move,
  Navigation,
  RotateCcw,
  Save,
  Sun,
  Trophy,
  Car,
  Undo2,
  Utensils,
  ZoomIn,
  ZoomOut,
  DoorOpen,
} from 'lucide-react';
import { CAMPUS_BUILDINGS } from '../data/campusData';
import { VIIT_VERIFIED_LOCATIONS } from '../data/campusLocationsData';
import {
  ALL_DISCOVERED_ASSETS,
  GLOBAL_FALLBACK_IMAGE,
  resolveCampusMapImage,
  resolveLocationGallery,
  resolveLocationImage,
} from '../data/imageManifest';
import { PANORAMA_SCENES } from '../data/panoramaData';

type OverviewGroup = 'academic' | 'hostel' | 'sports' | 'landmark';

interface OverviewHotspot {
  assetId: string;
  locationId: string;
  name: string;
  shortCode: string;
  group: OverviewGroup;
  x: number | null; // documented percentage X from official Explore Our Campus layout (null = needs manual positioning)
  y: number | null; // documented percentage Y from official Explore Our Campus layout (null = needs manual positioning)
  isPlaced: boolean;
  description: string;
  sourcePage: string;
  officialFilename: string;
  mapBuildingId: string | null;
  sceneId: string | null;
  gpsStatus: 'verified-map' | 'approximate' | 'pending-survey';
}

const GROUP_META: Record<
  OverviewGroup,
  { label: string; color: string; bgSoft: string; text: string; border: string }
> = {
  academic: {
    label: 'Academic & Labs',
    color: '#1d4ed8',
    bgSoft: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
  },
  hostel: {
    label: 'Hostel & Entrance',
    color: '#4338ca',
    bgSoft: 'bg-indigo-50',
    text: 'text-indigo-800',
    border: 'border-indigo-200',
  },
  sports: {
    label: 'Sports & Grounds',
    color: '#0284c7',
    bgSoft: 'bg-sky-50',
    text: 'text-sky-800',
    border: 'border-sky-200',
  },
  landmark: {
    label: 'Campus Landmarks',
    color: '#0f766e',
    bgSoft: 'bg-teal-50',
    text: 'text-teal-800',
    border: 'border-teal-200',
  },
};

function getHotspotGroup(locationId: string): OverviewGroup {
  if (['adm', 'eng', 'csl', 'lib', 'hum'].includes(locationId)) return 'academic';
  if (['hst-n', 'hst-s'].includes(locationId)) return 'hostel';
  if (['aud', 'ground-2', 'ground-3', 'ground-4'].includes(locationId)) return 'sports';
  return 'landmark';
}

function getHotspotShortCode(locationId: string): string {
  const map: Record<string, string> = {
    adm: 'MAIN',
    eng: 'DHB',
    csl: 'MCL',
    lib: 'LIB',
    hum: 'SEM',
    can: 'CAF',
    'hst-n': 'LSH',
    'hst-s': 'ENT',
    aud: 'GRD',
    'ground-2': 'G2',
    'ground-3': 'G3',
    'ground-4': 'G4',
    phy: 'SLR',
    temple: 'TMP',
    'parking-area': 'PRK',
    'g-foyer': 'GFY',
  };
  return map[locationId] ?? locationId.toUpperCase().slice(0, 4);
}

function getHotspotIcon(locationId: string) {
  switch (locationId) {
    case 'adm':
      return Building2;
    case 'lib':
      return BookOpen;
    case 'eng':
    case 'hum':
      return GraduationCap;
    case 'csl':
      return FlaskConical;
    case 'can':
      return Utensils;
    case 'hst-n':
      return BedDouble;
    case 'hst-s':
      return DoorOpen;
    case 'aud':
    case 'ground-2':
    case 'ground-3':
    case 'ground-4':
      return Trophy;
    case 'phy':
      return Sun;
    case 'parking-area':
      return Car;
    default:
      return MapPin;
  }
}

/** Verified campus descriptions extracted from official VIIT Explore Our Campus metadata */
const OFFICIAL_HOTSPOT_DESCRIPTIONS: Record<string, string> = {
  eng: 'Home to key engineering departments, Dharithri Block is a hub of innovation and learning featuring modern classrooms and collaborative spaces.',
  aud: 'The main college ground is a large open space used for cricket, football, long jump, and running events like marathons, plus major college events, sports meets, and cultural programs.',
  adm: 'The administrative and academic heart of the campus, featuring the central library, administrative offices, and lecture halls.',
  'hst-n': 'A secure and comfortable residential facility for female students, offering amenities for a conducive living and learning environment.',
  phy: "A dedicated solar energy park showcasing Vignan's commitment to renewable energy and sustainable campus practices.",
  'hst-s': 'The grand entrance to the VIIT campus, welcoming students, faculty, and visitors to the campus community.',
  'ground-2': 'An outdoor ground where students play kho-kho, kabaddi, and other traditional small games.',
  'ground-3': 'A ground specially designated for kabaddi and volleyball practice and competitions.',
  'ground-4': 'A spacious ground used for basketball, volleyball, and college assemblies.',
  temple: 'Vinayaka Temple is a quiet, peaceful spiritual spot on campus where students can reflect or pray.',
  'parking-area': 'Accessible student parking area with space for bikes and vehicles close to the main college buildings.',
  csl: 'Well-equipped laboratories where students gain hands-on experience in Mechanical and Civil engineering experiments and projects.',
  'g-foyer': 'G Foyer is a separate campus destination located beside Seminar Halls (not a Main Block F1–F4 or 5th-floor room). Currently anchored to Seminar Halls as a reference pending field GPS and walkway verification.',
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.25;
const IS_DEV = import.meta.env.DEV;

function clampPercent(value: number): number {
  return Number(Math.max(0, Math.min(100, value)).toFixed(1));
}

interface CampusOverviewMapProps {
  /** Optional initial selected hotspot locationId (e.g. 'adm', 'eng', 'ground-2') */
  initialLocationId?: string;
  /** Optional callback when user chooses "Set as Route Destination" */
  onSelectDestination?: (buildingId: string) => void;
  /** Optional callback to open matching simulated 360° scene directly */
  onOpenScene?: (sceneId: string) => void;
}

export const CampusOverviewMap: React.FC<CampusOverviewMapProps> = ({
  initialLocationId = 'adm',
  onSelectDestination,
  onOpenScene,
}) => {
  const navigate = useNavigate();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const mapAsset = useMemo(() => resolveCampusMapImage(), []);
  const [mapImgSrc, setMapImgSrc] = useState(mapAsset.src);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Build all Locations dataset entries: 12 with documented image percentages + unplaced items (no guessed coords)
  const hotspots = useMemo<OverviewHotspot[]>(() => {
    const mappedIds = new Set(CAMPUS_BUILDINGS.map((b) => b.id));
    const verifiedByMap = new Map(
      VIIT_VERIFIED_LOCATIONS.filter((v) => v.mapBuildingId).map((v) => [v.mapBuildingId!, v])
    );

    const placedItems: OverviewHotspot[] = ALL_DISCOVERED_ASSETS.filter(
      (a) => a.hotspotPercent !== null && a.role === 'primary'
    ).map((asset) => {
      const verifiedRec =
        VIIT_VERIFIED_LOCATIONS.find((v) => v.id === asset.locationId) ??
        verifiedByMap.get(asset.locationId);
      const isMapped = mappedIds.has(asset.locationId);
      const matchingScene =
        verifiedRec?.sceneId ??
        PANORAMA_SCENES.find((s) => s.buildingId === asset.locationId)?.id ??
        null;

      return {
        assetId: asset.id,
        locationId: asset.locationId,
        name: asset.locationName,
        shortCode: getHotspotShortCode(asset.locationId),
        group: getHotspotGroup(asset.locationId),
        x: asset.hotspotPercent!.x,
        y: asset.hotspotPercent!.y,
        isPlaced: true,
        description:
          OFFICIAL_HOTSPOT_DESCRIPTIONS[asset.locationId] ??
          verifiedRec?.notes ??
          'Documented VIIT campus landmark.',
        sourcePage: asset.sourcePage,
        officialFilename: asset.officialFilename,
        mapBuildingId: isMapped ? asset.locationId : null,
        sceneId: matchingScene,
        gpsStatus:
          verifiedRec?.verificationStatus === 'official-documented' ||
          verifiedRec?.verificationStatus === 'map-reference'
            ? 'verified-map'
            : verifiedRec?.verificationStatus === 'approximate'
              ? 'approximate'
              : 'pending-survey',
      };
    });

    const placedLocationIds = new Set(placedItems.map((h) => h.locationId));

    // Include remaining Locations dataset entries (e.g. Library, Seminar Halls, Cafeteria) without inventing aerial % coordinates
    const unplacedItems: OverviewHotspot[] = CAMPUS_BUILDINGS.filter(
      (b) => !placedLocationIds.has(b.id)
    ).map((building) => {
      const verifiedRec = verifiedByMap.get(building.id);
      const imgMeta = resolveLocationImage(building.id);
      const matchingScene =
        verifiedRec?.sceneId ??
        PANORAMA_SCENES.find((s) => s.buildingId === building.id)?.id ??
        null;

      return {
        assetId: imgMeta.primaryAssetId ?? building.id,
        locationId: building.id,
        name: building.name,
        shortCode: building.shortCode,
        group: getHotspotGroup(building.id),
        x: null,
        y: null,
        isPlaced: false,
        description: OFFICIAL_HOTSPOT_DESCRIPTIONS[building.id] ?? building.description,
        sourcePage: imgMeta.sourcePage,
        officialFilename: imgMeta.filename ?? `${building.id}.jpg`,
        mapBuildingId: building.id,
        sceneId: matchingScene,
        gpsStatus:
          verifiedRec?.verificationStatus === 'official-documented' ||
          verifiedRec?.verificationStatus === 'map-reference'
            ? 'verified-map'
            : verifiedRec?.verificationStatus === 'approximate'
              ? 'approximate'
              : 'pending-survey',
      };
    });

    return [...placedItems, ...unplacedItems];
  }, []);

  const [selectedId, setSelectedId] = useState<string>(() => {
    const match = hotspots.find((h) => h.locationId === initialLocationId);
    return match ? match.locationId : hotspots[0]?.locationId ?? 'adm';
  });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState<OverviewGroup | 'all'>('all');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Development-only hotspot calibration state (stripped from production builds)
  const [editMode, setEditMode] = useState(false);
  const [draftCoords, setDraftCoords] = useState<Record<string, { x: number; y: number }>>({});
  const [savedOverrides, setSavedOverrides] = useState<Record<string, { x: number; y: number }>>({});
  const [draggingHotspotId, setDraggingHotspotId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);

  const dragRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });
  const hotspotDragRef = useRef<{ active: boolean; assetId: string; locationId: string } | null>(null);

  const isEditingHotspots = IS_DEV && editMode;

  const getBaseCoords = useCallback(
    (hs: OverviewHotspot): { x: number; y: number } | null => {
      if (savedOverrides[hs.assetId]) return savedOverrides[hs.assetId];
      if (hs.x === null || hs.y === null) return null;
      return { x: hs.x, y: hs.y };
    },
    [savedOverrides]
  );

  const getHotspotCoords = useCallback(
    (hs: OverviewHotspot): { x: number; y: number } | null =>
      draftCoords[hs.assetId] ?? getBaseCoords(hs),
    [draftCoords, getBaseCoords]
  );

  const placedHotspots = useMemo(
    () => hotspots.filter((h) => h.isPlaced && h.x !== null && h.y !== null),
    [hotspots]
  );
  const unplacedHotspots = useMemo(
    () => hotspots.filter((h) => !h.isPlaced),
    [hotspots]
  );

  const modifiedHotspotIds = useMemo(
    () =>
      placedHotspots
        .filter((hs) => {
          const draft = draftCoords[hs.assetId];
          const base = getBaseCoords(hs);
          if (!draft || !base) return false;
          return draft.x !== base.x || draft.y !== base.y;
        })
        .map((hs) => hs.assetId),
    [placedHotspots, draftCoords, getBaseCoords]
  );

  const visibleHotspots = useMemo(
    () =>
      isEditingHotspots || activeGroup === 'all'
        ? hotspots
        : hotspots.filter((h) => h.group === activeGroup),
    [hotspots, activeGroup, isEditingHotspots]
  );

  const placedVisibleHotspots = useMemo(
    () => visibleHotspots.filter((h) => h.isPlaced && h.x !== null && h.y !== null),
    [visibleHotspots]
  );
  const unplacedVisibleHotspots = useMemo(
    () => visibleHotspots.filter((h) => !h.isPlaced),
    [visibleHotspots]
  );

  const selected = useMemo(
    () => hotspots.find((h) => h.locationId === selectedId) ?? hotspots[0],
    [hotspots, selectedId]
  );
  const selectedCoords = getHotspotCoords(selected);
  const isSelectedModified = modifiedHotspotIds.includes(selected.assetId);

  const selectedImage = useMemo(
    () => resolveLocationImage(selected.locationId === 'g-foyer' ? 'hum' : selected.locationId),
    [selected.locationId]
  );
  const selectedGallery = useMemo(
    () => resolveLocationGallery(selected.locationId),
    [selected.locationId]
  );

  const [detailImgSrc, setDetailImgSrc] = useState(selectedImage.src);
  const [detailImgLoaded, setDetailImgLoaded] = useState(false);

  useEffect(() => {
    setDetailImgSrc(selectedImage.src);
    setDetailImgLoaded(false);
  }, [selectedImage.src]);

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

  const handleReset = useCallback(() => {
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
    const next = clampPan(
      dragRef.current.originX + (e.clientX - dragRef.current.startX),
      dragRef.current.originY + (e.clientY - dragRef.current.startY),
      zoom
    );
    setPan(next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      setIsDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if capture already released
      }
    }
  };

  const handleHotspotPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    hs: OverviewHotspot
  ) => {
    if (!isEditingHotspots || e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    hotspotDragRef.current = { active: true, assetId: hs.assetId, locationId: hs.locationId };
    setDraggingHotspotId(hs.assetId);
    setSelectedId(hs.locationId);
    setHoveredId(hs.locationId);
    setSaveState('idle');
    setSaveMessage('');
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleHotspotPointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    hs: OverviewHotspot
  ) => {
    if (
      !isEditingHotspots ||
      !hotspotDragRef.current?.active ||
      hotspotDragRef.current.assetId !== hs.assetId
    ) {
      return;
    }
    e.stopPropagation();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nextX = clampPercent(((e.clientX - rect.left) / rect.width) * 100);
    const nextY = clampPercent(((e.clientY - rect.top) / rect.height) * 100);
    setDraftCoords((prev) => ({
      ...prev,
      [hs.assetId]: { x: nextX, y: nextY },
    }));
  };

  const handleHotspotPointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    hs: OverviewHotspot
  ) => {
    if (!hotspotDragRef.current || hotspotDragRef.current.assetId !== hs.assetId) return;
    e.stopPropagation();
    hotspotDragRef.current = null;
    setDraggingHotspotId(null);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if capture already released
    }
  };

  const handleResetDrafts = () => {
    setDraftCoords({});
    setSaveState('idle');
    setSaveMessage('Unsaved adjustments discarded.');
  };

  const handleCopyHotspotsJson = async () => {
    if (!IS_DEV) return;
    const payload = Object.fromEntries(
      placedHotspots.map((hs) => [hs.assetId, getHotspotCoords(hs)])
    );
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      setSaveState('error');
      setSaveMessage('Clipboard permission denied. Use Save to Manifest instead.');
    }
  };

  const handleSaveHotspots = async () => {
    if (!IS_DEV || modifiedHotspotIds.length === 0) return;
    setSaveState('saving');
    setSaveMessage('Saving hotspot coordinates to manifest...');
    const hotspotsPayload: Record<string, { x: number; y: number }> = {};
    for (const hs of placedHotspots) {
      if (modifiedHotspotIds.includes(hs.assetId)) {
        const coords = getHotspotCoords(hs);
        if (coords) hotspotsPayload[hs.assetId] = coords;
      }
    }
    try {
      const response = await fetch('/__dev/save-hotspots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hotspots: hotspotsPayload }),
      });
      const result = (await response.json()) as {
        ok?: boolean;
        updatedCount?: number;
        error?: string;
      };
      if (!response.ok || !result.ok) {
        throw new Error(result.error ?? `Save failed with HTTP ${response.status}`);
      }
      setSavedOverrides((prev) => ({ ...prev, ...hotspotsPayload }));
      setDraftCoords({});
      setSaveState('saved');
      setSaveMessage(
        `Saved ${result.updatedCount ?? modifiedHotspotIds.length} hotspot(s) to imageManifest.ts and approved-images.config.json.`
      );
    } catch (err) {
      setSaveState('error');
      setSaveMessage(
        err instanceof Error ? err.message : 'Unable to save hotspots. Run via npm.cmd run dev.'
      );
    }
  };

  // Accessible keyboard navigation across hotspots + zoom shortcuts
  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (visibleHotspots.length === 0) return;
    const curIdx = Math.max(
      0,
      visibleHotspots.findIndex((h) => h.locationId === selectedId)
    );
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedId(visibleHotspots[(curIdx + 1) % visibleHotspots.length].locationId);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedId(
        visibleHotspots[(curIdx - 1 + visibleHotspots.length) % visibleHotspots.length].locationId
      );
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSelectedId(visibleHotspots[0].locationId);
    } else if (e.key === 'End') {
      e.preventDefault();
      setSelectedId(visibleHotspots[visibleHotspots.length - 1].locationId);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      handleZoom(ZOOM_STEP);
    } else if (e.key === '-') {
      e.preventDefault();
      handleZoom(-ZOOM_STEP);
    } else if (e.key === '0' || e.key.toLowerCase() === 'r') {
      e.preventDefault();
      handleReset();
    }
  };

  const handleRouteDestination = (buildingId: string) => {
    if (onSelectDestination) {
      onSelectDestination(buildingId);
      return;
    }
    navigate(`/map?dest=${buildingId}`);
  };

  const handleSceneJump = (sceneId: string) => {
    if (onOpenScene) {
      onOpenScene(sceneId);
      return;
    }
    navigate(`/explore/${sceneId}`);
  };

  const SelectedIcon = getHotspotIcon(selected.locationId);
  const selectedGroupMeta = GROUP_META[selected.group];

  return (
    <section
      aria-label="Interactive Aerial Campus Overview Map"
      className="space-y-5"
    >
      {/* Clear Disclaimer Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950">
        <div className="flex items-start gap-2.5">
          <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Overview Visualization Notice:</strong>{' '}
            {mapAsset.isOfficial
              ? 'Official VIIT aerial drone image active (approved).'
              : 'Displaying local public/images/official/campus-map.png (1920×1007 PNG) for local preview — copyright reuse permission is NOT confirmed; do not redistribute publicly.'}{' '}
            Hotspot positions match the documented official percentages —{' '}
            <strong>not surveyed GPS coordinates, not live GPS tracking, and not a genuine 360° panorama.</strong>
          </p>
        </div>
        <span
          className={`shrink-0 self-start sm:self-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border ${
            mapAsset.isOfficial
              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
              : 'bg-white text-amber-800 border-amber-300'
          }`}
        >
          {mapAsset.isOfficial ? 'Official Approved' : 'Permission Pending'}
        </span>
      </div>

      {/* Category Filter / Legend Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter campus hotspots">
          <button
            type="button"
            onClick={() => setActiveGroup('all')}
            aria-pressed={activeGroup === 'all'}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
              activeGroup === 'all'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-brand-cyan'
            }`}
          >
            All ({hotspots.length})
          </button>
          {(Object.keys(GROUP_META) as OverviewGroup[]).map((gKey) => {
            const g = GROUP_META[gKey];
            const count = hotspots.filter((h) => h.group === gKey).length;
            const active = activeGroup === gKey;
            return (
              <button
                key={gKey}
                type="button"
                onClick={() => setActiveGroup(active ? 'all' : gKey)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-brand-cyan'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/80"
                  style={{ backgroundColor: g.color }}
                />
                <span>{g.label}</span>
                <span className={active ? 'text-cyan-300' : 'text-slate-400'}>({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {IS_DEV && (
            <button
              type="button"
              onClick={() => {
                setEditMode((prev) => !prev);
                setSaveState('idle');
                setSaveMessage('');
              }}
              aria-pressed={editMode}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                editMode
                  ? 'bg-amber-500 text-navy-950 border-amber-600 shadow-sm'
                  : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
              }`}
            >
              <Move className="h-3.5 w-3.5" />
              {editMode ? 'Exit Edit Mode (Dev)' : 'Edit Hotspots (Dev)'}
            </button>
          )}
          <p className="text-[11px] font-medium text-slate-500">
            Keyboard: Arrow keys cycle pins · <span className="font-mono">+</span>/<span className="font-mono">-</span> zoom · <span className="font-mono">R</span> reset
          </p>
        </div>
      </div>

      {/* Main Responsive Split Grid: Map (7 cols) + Details Card (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Interactive Aerial Map Stage */}
        <div className="lg:col-span-8 space-y-3">
          <div
            ref={stageRef}
            tabIndex={0}
            onKeyDown={handleStageKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="application"
            aria-label={`VIIT Campus Aerial Overview Map with ${placedHotspots.length} positioned hotspots and ${unplacedHotspots.length} locations awaiting manual positioning`}
            className={`relative w-full aspect-[1920/1007] min-h-[280px] sm:min-h-[380px] rounded-3xl overflow-hidden border bg-navy-950 shadow-glass-lg select-none focus:outline-none focus:ring-2 focus:ring-brand-cyan ${
              isEditingHotspots
                ? 'border-amber-400 ring-2 ring-amber-300/60'
                : 'border-slate-200'
            } ${
              zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
            }`}
          >
            {/* Scaled Canvas holding both image AND markers so coordinates remain locked */}
            <div
              ref={canvasRef}
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
              className={`relative h-full w-full ${
                isDragging || draggingHotspotId ? '' : 'transition-transform duration-200 ease-out'
              }`}
            >
              {!mapLoaded && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 animate-pulse bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900"
                />
              )}
              <img
                src={mapImgSrc}
                alt={
                  mapImgSrc === mapAsset.fallbackSrc
                    ? 'Simulated campus aerial overview fallback visualization'
                    : 'VIIT Campus aerial overview map (local copy; permission pending)'
                }
                draggable={false}
                onLoad={() => setMapLoaded(true)}
                onError={() => {
                  if (mapImgSrc !== mapAsset.fallbackSrc) {
                    setMapImgSrc(mapAsset.fallbackSrc);
                  }
                  setMapLoaded(true);
                }}
                className={`h-full w-full object-cover pointer-events-none transition-opacity duration-500 ${
                  mapLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* Subtle scrim to make pins crisp without darkening the campus */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/45 via-transparent to-navy-950/25" />

              {/* Clickable Documented Hotspot Markers (only items with verified image-relative coordinates) */}
              {placedVisibleHotspots.map((hs) => {
                const coords = getHotspotCoords(hs);
                if (!coords) return null;
                const isModified = isEditingHotspots && modifiedHotspotIds.includes(hs.assetId);
                const isPinDragging = isEditingHotspots && draggingHotspotId === hs.assetId;
                const isSelected = hs.locationId === selected.locationId;
                const isHovered = hoveredId === hs.locationId;
                const groupMeta = GROUP_META[hs.group];
                const HsIcon = getHotspotIcon(hs.locationId);
                // Keep tooltip inside frame for edges (e.g. Temple at x=9.5%, Main Entrance at y=95.7%)
                const tooltipHorizontal =
                  coords.x < 18
                    ? 'left-0 translate-x-0'
                    : coords.x > 82
                      ? 'right-0 translate-x-0'
                      : 'left-1/2 -translate-x-1/2';
                const tooltipVertical = coords.y < 22 ? 'top-full mt-2' : 'bottom-full mb-2';

                return (
                  <div
                    key={hs.assetId}
                    style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                      isPinDragging ? 'z-40' : isSelected ? 'z-30' : isHovered ? 'z-20' : 'z-10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(hs.locationId);
                      }}
                      onPointerDown={(e) => handleHotspotPointerDown(e, hs)}
                      onPointerMove={(e) => handleHotspotPointerMove(e, hs)}
                      onPointerUp={(e) => handleHotspotPointerUp(e, hs)}
                      onPointerCancel={(e) => handleHotspotPointerUp(e, hs)}
                      onMouseEnter={() => setHoveredId(hs.locationId)}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => setHoveredId(hs.locationId)}
                      onBlur={() => setHoveredId(null)}
                      title={
                        isEditingHotspots
                          ? `Drag to reposition ${hs.name} (${coords.x.toFixed(1)}%, ${coords.y.toFixed(1)}%)`
                          : hs.name
                      }
                      aria-label={`${hs.name} (${coords.x.toFixed(1)}%, ${coords.y.toFixed(1)}%)${
                        isEditingHotspots ? ' — drag to adjust position' : ''
                      }`}
                      aria-pressed={isSelected}
                      style={{
                        transform: `scale(${1 / Math.max(1, zoom * 0.65 + 0.35)})`,
                        touchAction: isEditingHotspots ? 'none' : undefined,
                      }}
                      className={`group relative flex items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 focus:ring-offset-navy-950 ${
                        isEditingHotspots
                          ? isPinDragging
                            ? 'cursor-grabbing'
                            : 'cursor-grab'
                          : 'cursor-pointer'
                      }`}
                    >
                      {isSelected && !isPinDragging && (
                        <span
                          className="marker-pulse-ring absolute -inset-2 rounded-full"
                          style={{ backgroundColor: isModified ? '#f59e0b' : '#22d3ee' }}
                        />
                      )}
                      <span
                        className={`relative flex items-center justify-center rounded-full border-2 border-white shadow-glass-lg ${
                          isPinDragging ? '' : 'transition-all duration-200'
                        } ${
                          isModified
                            ? 'h-9 w-9 sm:h-10 sm:w-10 ring-4 ring-amber-400/70'
                            : isSelected
                              ? 'h-9 w-9 sm:h-10 sm:w-10 scale-110 ring-4 ring-cyan-400/40'
                              : 'h-7 w-7 sm:h-8 sm:w-8 hover:scale-110'
                        }`}
                        style={{
                          backgroundColor: isModified
                            ? '#d97706'
                            : isSelected
                              ? '#0891b2'
                              : groupMeta.color,
                        }}
                      >
                        <HsIcon className={isSelected || isModified ? 'h-4 w-4 sm:h-5 sm:w-5 text-white' : 'h-3.5 w-3.5 text-white'} />
                      </span>

                      {/* Tooltip on hover/focus OR clean label when selected (avoids image clutter) */}
                      {(isSelected || isHovered || isPinDragging) && (
                        <span
                          className={`pointer-events-none absolute ${tooltipHorizontal} ${tooltipVertical} whitespace-nowrap rounded-xl border px-2.5 py-1 text-[10px] sm:text-[11px] font-bold shadow-glass-lg backdrop-blur-md transition-all ${
                            isModified || isPinDragging
                              ? 'bg-amber-950/95 text-amber-100 border-amber-400/80'
                              : isSelected
                                ? 'bg-navy-950/95 text-white border-cyan-400/60'
                                : 'bg-white/95 text-navy-950 border-slate-200'
                          }`}
                        >
                          {hs.name}
                          {isEditingHotspots && (
                            <span className="ml-1.5 font-mono text-[10px] opacity-90">
                              {coords.x.toFixed(1)}% · {coords.y.toFixed(1)}%
                            </span>
                          )}
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Top-Left Badge */}
            <div className="pointer-events-none absolute top-3 left-3 z-40 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-950/85 border border-cyan-400/30 px-2.5 py-1 text-[10px] font-bold text-cyan-200 backdrop-blur-md">
                <MapPin className="h-3 w-3 text-cyan-400" />
                {placedVisibleHotspots.length} Pinned Hotspot{placedVisibleHotspots.length === 1 ? '' : 's'}
                {unplacedVisibleHotspots.length > 0 && (
                  <span className="text-amber-300 font-semibold">
                    · {unplacedVisibleHotspots.length} awaiting pos.
                  </span>
                )}
              </span>
              {zoom > 1 && (
                <span className="rounded-full bg-navy-950/85 border border-white/20 px-2 py-1 text-[10px] font-mono font-bold text-white backdrop-blur-md">
                  {zoom.toFixed(2)}× · Drag to pan
                </span>
              )}
            </div>

            {/* Top-Right Zoom / Reset Controls */}
            <div
              className="absolute top-3 right-3 z-40 flex flex-col gap-1.5"
              role="group"
              aria-label="Aerial map zoom controls"
            >
              <button
                type="button"
                onClick={() => handleZoom(ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
                title="Zoom in (+)"
                aria-label="Zoom in"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-950/85 border border-white/20 text-white hover:bg-brand-cyan hover:text-navy-950 disabled:opacity-40 backdrop-blur-md shadow-glass transition-colors"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleZoom(-ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
                title="Zoom out (-)"
                aria-label="Zoom out"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-950/85 border border-white/20 text-white hover:bg-brand-cyan hover:text-navy-950 disabled:opacity-40 backdrop-blur-md shadow-glass transition-colors"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Reset zoom and position (R)"
                aria-label="Reset zoom and position"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-950/85 border border-white/20 text-white hover:bg-brand-cyan hover:text-navy-950 backdrop-blur-md shadow-glass transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Dev-Only Hotspot Calibration Bar */}
          {IS_DEV && editMode && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 space-y-2.5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-navy-950">
                    <Move className="h-3 w-3" />
                    Dev Calibration
                  </span>
                  <span className="text-xs font-semibold text-amber-950">
                    {modifiedHotspotIds.length === 0
                      ? `All ${placedHotspots.length} positioned hotspots shown — drag any pin to adjust (${unplacedHotspots.length} awaiting manual positioning).`
                      : `${modifiedHotspotIds.length} unsaved change${modifiedHotspotIds.length === 1 ? '' : 's'} ready to save.`}
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold uppercase text-amber-800">
                  DEV ONLY — stripped from production builds
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveHotspots}
                  disabled={modifiedHotspotIds.length === 0 || saveState === 'saving'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-45 px-3 py-1.5 text-xs font-bold text-white transition-colors"
                >
                  <Save className="h-3.5 w-3.5 text-cyan-300" />
                  {saveState === 'saving' ? 'Saving...' : 'Save to Manifest'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyHotspotsJson}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950 transition-colors"
                >
                  {copiedJson ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedJson ? 'Copied JSON' : 'Copy JSON'}
                </button>
                <button
                  type="button"
                  onClick={handleResetDrafts}
                  disabled={modifiedHotspotIds.length === 0 || saveState === 'saving'}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-100 disabled:opacity-45 px-3 py-1.5 text-xs font-bold text-amber-950 transition-colors"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Reset Drafts
                </button>
              </div>

              {saveMessage && (
                <p
                  role="status"
                  className={`text-[11px] font-semibold ${
                    saveState === 'error'
                      ? 'text-red-700'
                      : saveState === 'saved'
                        ? 'text-emerald-800'
                        : 'text-amber-900'
                  }`}
                >
                  {saveMessage}
                </p>
              )}
            </div>
          )}

          {/* Quick-Select Strip for Mobile & Fast Keyboard Access */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {visibleHotspots.map((hs) => {
              const active = hs.locationId === selected.locationId;
              return (
                <button
                  key={hs.assetId}
                  type="button"
                  onClick={() => setSelectedId(hs.locationId)}
                  aria-pressed={active}
                  title={
                    hs.isPlaced
                      ? hs.name
                      : `${hs.name} — awaiting manual positioning on aerial image`
                  }
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-all ${
                    active
                      ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                      : hs.isPlaced
                        ? 'bg-white text-slate-700 border-slate-200 hover:border-brand-cyan'
                        : 'bg-amber-50/80 text-amber-950 border-amber-300 border-dashed hover:border-amber-500'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: active
                        ? '#22d3ee'
                        : hs.isPlaced
                          ? GROUP_META[hs.group].color
                          : '#d97706',
                    }}
                  />
                  <span className="whitespace-nowrap">{hs.name}</span>
                  {!hs.isPlaced && (
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wide ${
                        active ? 'text-amber-300' : 'text-amber-700'
                      }`}
                    >
                      Manual
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {unplacedVisibleHotspots.length > 0 && (
            <p className="text-[11px] text-amber-900 bg-amber-50/90 border border-amber-200/80 rounded-xl px-3 py-2 flex items-center gap-2">
              <Info className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span>
                <strong>Needs manual positioning on the aerial photo:</strong>{' '}
                {unplacedVisibleHotspots.map((h) => h.name).join(', ')}. Click them above to view their existing details and uploaded photos — no pin is guessed on the image.
              </span>
            </p>
          )}
        </div>

        {/* Selected Hotspot Details Card */}
        <aside className="lg:col-span-4 rounded-3xl bg-white border border-slate-200 shadow-glass overflow-hidden">
          <div className="relative aspect-[16/10] sm:aspect-[4/3] lg:h-52 lg:aspect-auto w-full bg-navy-900 overflow-hidden">
            {!detailImgLoaded && (
              <div
                aria-hidden="true"
                className="absolute inset-0 animate-pulse bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900"
              />
            )}
            <img
              key={detailImgSrc}
              src={detailImgSrc}
              alt={selected.name}
              onLoad={() => setDetailImgLoaded(true)}
              onError={() => {
                if (detailImgSrc !== selectedImage.fallbackSrc) {
                  setDetailImgSrc(selectedImage.fallbackSrc);
                } else if (detailImgSrc !== GLOBAL_FALLBACK_IMAGE) {
                  setDetailImgSrc(GLOBAL_FALLBACK_IMAGE);
                }
                setDetailImgLoaded(true);
              }}
              className={`h-full w-full object-cover transition-all duration-500 hover:scale-105 ${
                detailImgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/30 to-transparent" />

            <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold border ${selectedGroupMeta.bgSoft} ${selectedGroupMeta.text} ${selectedGroupMeta.border}`}
              >
                <SelectedIcon className="h-3 w-3" />
                {selected.shortCode}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold backdrop-blur-md border ${
                  selectedImage.isOfficial
                    ? 'bg-emerald-500/90 text-white border-emerald-300/60'
                    : selectedImage.isLocalPhoto
                      ? 'bg-sky-500/90 text-white border-sky-200/70'
                      : 'bg-amber-500/90 text-navy-950 border-amber-300/60'
                }`}
              >
                <ImageIcon className="h-2.5 w-2.5" />
                {selectedImage.isOfficial
                  ? 'Official VIIT'
                  : selectedImage.isLocalPhoto
                    ? 'Local Photo'
                    : 'Fallback Preview'}
              </span>
            </div>

            <div className="absolute bottom-3 left-4 right-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                {selectedGroupMeta.label}
              </p>
              <h3 className="font-display text-lg font-bold text-white leading-tight mt-0.5">
                {selected.name}
              </h3>
            </div>
          </div>

          <div className="p-4 space-y-4">
            <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
              {selected.description}
            </p>

            {/* Additional Approved Official Gallery Thumbnails (if synced) */}
            {selectedGallery.filter((g) => g.isOfficial && g.localPath).length > 1 && (
              <div className="grid grid-cols-3 gap-1.5">
                {selectedGallery
                  .filter((g) => g.isOfficial && g.localPath)
                  .slice(0, 3)
                  .map((g) => (
                    <div
                      key={g.assetId}
                      className="overflow-hidden rounded-lg border border-slate-200 aspect-video bg-slate-100"
                    >
                      <img src={g.localPath!} alt={g.label} className="h-full w-full object-cover" />
                    </div>
                  ))}
              </div>
            )}

            {/* Documented Image Position Metadata */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">Overview Position</span>
                <span
                  className={`font-mono text-[10px] font-bold rounded px-1.5 py-0.5 border ${
                    !selectedCoords
                      ? 'text-amber-900 bg-amber-100 border-amber-300'
                      : isSelectedModified
                        ? 'text-amber-900 bg-amber-100 border-amber-300'
                        : 'text-brand-blue bg-blue-50 border-blue-200'
                  }`}
                >
                  {selectedCoords
                    ? `X: ${selectedCoords.x.toFixed(1)}% · Y: ${selectedCoords.y.toFixed(1)}%${isSelectedModified ? ' (draft)' : ''}`
                    : 'Not positioned'}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-500 leading-snug">
                {selectedCoords ? (
                  <>
                    Documented percentage from the official VIIT <em>Explore Our Campus</em> map — <strong>not a surveyed GPS coordinate</strong>. Some pins sit offset on this 1920×1007 photo and are awaiting manual review.
                  </>
                ) : (
                  <>
                    This location is in the existing Locations dataset with its uploaded photograph, but has <strong>no verified image-relative position</strong> on the official <em>Explore Our Campus</em> aerial photo yet. Flagged for manual positioning rather than guessing.
                  </>
                )}
              </p>
              <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 text-[10px]">
                <span
                  className={
                    selected.gpsStatus === 'verified-map'
                      ? 'font-semibold text-emerald-700'
                      : selected.gpsStatus === 'approximate'
                        ? 'font-semibold text-amber-700'
                        : 'font-semibold text-slate-500'
                  }
                >
                  {selected.gpsStatus === 'verified-map'
                    ? 'Map: Cross-checked position'
                    : selected.gpsStatus === 'approximate'
                      ? 'Map: Approximate position'
                      : 'Map: Pending GPS survey'}
                </span>
                <a
                  href={selected.sourcePage}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 font-bold text-brand-blue hover:underline"
                >
                  Source
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
              {selected.mapBuildingId ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleRouteDestination(selected.mapBuildingId!)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan py-2.5 px-4 text-xs font-bold text-white shadow-sm hover:brightness-105 transition-all"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Select as Route Destination
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/map?dest=${selected.mapBuildingId}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 py-2 px-3 text-xs font-bold text-white transition-colors"
                    >
                      <MapIcon className="h-3.5 w-3.5 text-cyan-300" />
                      Leaflet Map
                    </Link>
                    {selected.sceneId ? (
                      <button
                        type="button"
                        onClick={() => handleSceneJump(selected.sceneId!)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 py-2 px-3 text-xs font-bold text-slate-800 transition-colors"
                      >
                        <Compass className="h-3.5 w-3.5 text-brand-blue" />
                        360° Preview
                      </button>
                    ) : (
                      <Link
                        to="/locations"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 py-2 px-3 text-xs font-bold text-slate-800 transition-colors"
                      >
                        <Building2 className="h-3.5 w-3.5 text-brand-blue" />
                        Directory
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-xl bg-slate-100 border border-slate-200 px-3 py-2 text-[11px] text-slate-600 text-center">
                    Not placed on the Leaflet route map yet (exact GPS coordinates pending field survey).
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/map"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 py-2 px-3 text-xs font-bold text-white transition-colors"
                    >
                      <MapIcon className="h-3.5 w-3.5 text-cyan-300" />
                      Leaflet Map
                    </Link>
                    <Link
                      to="/locations"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 py-2 px-3 text-xs font-bold text-slate-800 transition-colors"
                    >
                      <Building2 className="h-3.5 w-3.5 text-brand-blue" />
                      Directory
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* Attribution Footer */}
            <p className="text-[10px] text-slate-400 leading-snug pt-2 border-t border-slate-100">
              {selectedImage.attribution} · File:{' '}
              <span className="font-mono">
                {selectedImage.filename ?? selected.officialFilename}
              </span>
              {selectedImage.dimensions && (
                <span> ({selectedImage.dimensions.width}×{selectedImage.dimensions.height})</span>
              )}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
};

export default CampusOverviewMap;
