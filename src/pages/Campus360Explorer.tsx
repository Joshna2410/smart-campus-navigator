import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Compass,
  DoorOpen,
  Info,
  Layers,
  Map,
  MapPin,
  Navigation,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { CampusOverviewMap } from '../components/CampusOverviewMap';
import { HorizontalPanoramaViewer } from '../components/HorizontalPanoramaViewer';
import { PanoramaViewer } from '../components/PanoramaViewer';
import { PrototypeFooter } from '../components/PrototypeFooter';
import { CAMPUS_BUILDINGS, CAMPUS_META, CATEGORIES } from '../data/campusData';
import { getImageIntegrationSummary, resolveCampusMapImage } from '../data/imageManifest';
import { PANORAMA_SCENES, UPCOMING_CAMPUS_FEATURES } from '../data/panoramaData';
import { getCategoryIcon } from '../lib/icons';
import { LocationCategory, PanoramaHotspot } from '../types/campus';

export const Campus360Explorer: React.FC = () => {
  const { sceneId } = useParams<{ sceneId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const overviewRef = useRef<HTMLElement>(null);

  const initialScene =
    PANORAMA_SCENES.find((s) => s.id === sceneId || s.buildingId === sceneId) ?? PANORAMA_SCENES[0];

  const [activeSceneId, setActiveSceneId] = useState(initialScene.id);
  const [selectedHotspot, setSelectedHotspot] = useState<PanoramaHotspot | null>(null);
  const [galleryFilter, setGalleryFilter] = useState<LocationCategory | 'all'>('all');

  // Scroll smoothly to Aerial Overview when requested via ?view=overview
  React.useEffect(() => {
    if (searchParams.get('view') === 'overview') {
      window.setTimeout(() => {
        overviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, [searchParams]);

  // Sync scene when route parameter changes (e.g. clicking 360° from another building)
  React.useEffect(() => {
    if (!sceneId) return;
    const match = PANORAMA_SCENES.find((s) => s.id === sceneId || s.buildingId === sceneId);
    if (match) {
      setActiveSceneId(match.id);
      setSelectedHotspot(null);
    }
  }, [sceneId]);

  const activeSceneIndex = Math.max(
    0,
    PANORAMA_SCENES.findIndex((s) => s.id === activeSceneId)
  );
  const activeScene = PANORAMA_SCENES[activeSceneIndex];
  const droneMapMeta = resolveCampusMapImage();
  const imageSummary = getImageIntegrationSummary();

  const buildingMap = useMemo(
    () => Object.fromEntries(CAMPUS_BUILDINGS.map((b) => [b.id, b])),
    []
  );

  const buildingCategoryMap = useMemo(
    () => Object.fromEntries(CAMPUS_BUILDINGS.map((b) => [b.id, b.category])),
    []
  );

  const selectedBuilding = selectedHotspot ? buildingMap[selectedHotspot.buildingId] : null;

  const filteredScenes = useMemo(() => {
    if (galleryFilter === 'all') return PANORAMA_SCENES;
    return PANORAMA_SCENES.filter((scene) => buildingCategoryMap[scene.buildingId] === galleryFilter);
  }, [galleryFilter, buildingCategoryMap]);

  const galleryCategories = useMemo(() => {
    const present = new Set<LocationCategory>();
    PANORAMA_SCENES.forEach((s) => {
      const cat = buildingCategoryMap[s.buildingId];
      if (cat) present.add(cat);
    });
    return Array.from(present);
  }, [buildingCategoryMap]);

  const selectScene = (id: string) => {
    setActiveSceneId(id);
    setSelectedHotspot(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrevScene = () => {
    const prevIdx = (activeSceneIndex - 1 + PANORAMA_SCENES.length) % PANORAMA_SCENES.length;
    selectScene(PANORAMA_SCENES[prevIdx].id);
  };

  const handleNextScene = () => {
    const nextIdx = (activeSceneIndex + 1) % PANORAMA_SCENES.length;
    selectScene(PANORAMA_SCENES[nextIdx].id);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-16">
      {/* Dark Navy Immersive Showcase Header + Viewer */}
      <section className="relative bg-gradient-to-b from-navy-950 via-navy-900 to-navy-950 text-white pt-6 pb-10 px-4 sm:px-6 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="pointer-events-none absolute top-16 right-1/4 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl" />

        <div className="relative mx-auto max-w-[1440px] space-y-5">
          {/* Top Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                  <Sparkles className="h-3 w-3" />
                  360° Campus Explorer
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-400/35 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                  <Info className="h-3 w-3" />
                  {activeScene.viewerMode === 'horizontal-panorama'
                    ? 'Wide Stitched Panorama'
                    : 'Simulated Demo Panoramas'}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Explore VIIT in 360°
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-2xl">
                Explore {CAMPUS_META.name} through 9 stitched campus panoramas, interactive previews, and our aerial overview map. Drag horizontally, zoom, or open fullscreen on laptop and mobile.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => overviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-cyan-300/35 px-3.5 py-2.5 text-xs font-bold text-cyan-200 transition-all"
              >
                <MapPin className="h-4 w-4 text-cyan-300" />
                Aerial Overview
              </button>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 text-xs font-bold text-white transition-all"
              >
                <ArrowLeft className="h-4 w-4 text-cyan-300" />
                Return to Map
              </Link>
              {activeScene.buildingId ? (
                <button
                  type="button"
                  onClick={() => navigate(`/map?dest=${activeScene.buildingId}`)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan px-4 py-2.5 text-xs font-bold text-white shadow-glow hover:brightness-105 transition-all"
                >
                  <Navigation className="h-4 w-4" />
                  Route Here
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 border border-amber-400/35 px-3 py-2.5 text-xs font-bold text-amber-200">
                  <Info className="h-3.5 w-3.5" />
                  Map Pin Pending
                </span>
              )}
            </div>
          </div>

          {/* Scene Quick Switcher Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {PANORAMA_SCENES.map((scene, idx) => {
              const active = scene.id === activeScene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => selectScene(scene.id)}
                  className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold border transition-all ${
                    active
                      ? 'bg-cyan-500 text-navy-950 border-cyan-300 shadow-glow'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-bold ${
                      active ? 'bg-navy-950/20 text-navy-950' : 'bg-white/10 text-cyan-300'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="whitespace-nowrap">{scene.title.split('&')[0].trim()}</span>
                </button>
              );
            })}
          </div>

          {/* Panorama Viewport + Floating Hotspot Info Drawer */}
          <div className="relative">
            {activeScene.viewerMode === 'horizontal-panorama' ? (
              <HorizontalPanoramaViewer
                title={activeScene.title}
                imageUrl={activeScene.imageUrl}
                alt={`${activeScene.title} wide stitched panorama`}
                instruction="Drag to explore"
                onPrevScene={handlePrevScene}
                onNextScene={handleNextScene}
              />
            ) : (
              <PanoramaViewer
                scene={activeScene}
                activeHotspotId={selectedHotspot?.id ?? null}
                onHotspotClick={(hs) => setSelectedHotspot(hs)}
                onPrevScene={handlePrevScene}
                onNextScene={handleNextScene}
                buildingCategoryMap={buildingCategoryMap}
              />
            )}

            {/* Hotspot Building Information Drawer Overlay */}
            {selectedHotspot && selectedBuilding && (
              <div className="mt-4 lg:mt-0 lg:absolute lg:top-16 lg:right-4 lg:w-[340px] z-40 rounded-2xl bg-white/95 text-slate-900 border border-slate-200 shadow-glass-lg backdrop-blur-xl overflow-hidden animate-slide-up">
                <div className="relative h-32 bg-navy-900 overflow-hidden">
                  <img
                    src={selectedBuilding.imageUrl}
                    alt={selectedBuilding.name}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/images/campus-overview.jpg';
                    }}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/30 to-transparent" />
                  <button
                    type="button"
                    onClick={() => setSelectedHotspot(null)}
                    aria-label="Close building info"
                    className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-navy-950/65 text-white border border-white/20 hover:bg-navy-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <div className="absolute bottom-2.5 left-3 right-3">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white mb-1"
                      style={{ backgroundColor: CATEGORIES[selectedBuilding.category].color }}
                    >
                      {(() => {
                        const CatIcon = getCategoryIcon(selectedBuilding.category);
                        return <CatIcon className="h-3 w-3" />;
                      })()}
                      {CATEGORIES[selectedBuilding.category].shortLabel} · {selectedBuilding.shortCode}
                    </span>
                    <h3 className="font-display text-sm font-bold text-white leading-tight">
                      {selectedBuilding.name}
                    </h3>
                  </div>
                </div>

                <div className="p-3.5 space-y-3">
                  <div className="rounded-xl bg-cyan-50 border border-cyan-200 px-2.5 py-2 text-[11px]">
                    <p className="font-bold text-cyan-900">{selectedHotspot.label}</p>
                    <p className="text-cyan-700">{selectedHotspot.hint}</p>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {selectedBuilding.description}
                  </p>

                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-brand-blue" />
                      {selectedBuilding.floors > 0 ? `${selectedBuilding.floors} floors` : 'Verified Landmark'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-brand-blue" />
                      {selectedBuilding.capacity}
                    </span>
                    <span className="inline-flex items-center gap-1 w-full mt-0.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {selectedBuilding.openingHours}
                    </span>
                  </div>

                  {/* Facilities */}
                  <div className="flex flex-wrap gap-1">
                    {selectedBuilding.facilities.slice(0, 4).map((f) => (
                      <span
                        key={f}
                        className="rounded-md bg-slate-100 border border-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                      >
                        {f}
                      </span>
                    ))}
                  </div>

                  {/* Key Room highlight */}
                  {selectedBuilding.rooms[0] && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200/60">
                      <DoorOpen className="h-3.5 w-3.5 text-brand-blue shrink-0" />
                      <span className="truncate">{selectedBuilding.rooms[0]}</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/map?dest=${selectedBuilding.id}`)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan py-2 text-xs font-bold text-white shadow-sm hover:brightness-105 transition-all"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Get Directions
                    </button>
                    {selectedHotspot.targetSceneId && selectedHotspot.targetSceneId !== activeScene.id ? (
                      <button
                        type="button"
                        onClick={() => selectScene(selectedHotspot.targetSceneId!)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-navy-900 hover:bg-navy-800 px-3 py-2 text-xs font-bold text-white transition-colors"
                      >
                        <Compass className="h-3.5 w-3.5 text-cyan-300" />
                        Enter
                      </button>
                    ) : (
                      <Link
                        to="/map"
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition-colors"
                      >
                        <Map className="h-3.5 w-3.5" />
                        Map
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Transparent Simulated Imagery Notice Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl bg-white/5 border border-white/10 px-4 py-2.5 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-amber-300 shrink-0" />
              <span>
                <strong className="text-white">
                  {activeScene.viewerMode === 'horizontal-panorama'
                    ? 'Panorama Notice:'
                    : 'Simulated Preview Notice:'}
                </strong>{' '}
                {activeScene.simulatedNotice}. Aerial map: <strong className="text-amber-200">{droneMapMeta.isOfficial ? 'Official VIIT photo (approved)' : 'Local campus-map.png (permission pending)'}</strong> ({imageSummary.approvedCount}/{imageSummary.totalDiscovered} approved). Visit{' '}
                <a
                  href={CAMPUS_META.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cyan-300 underline hover:text-cyan-200 font-semibold"
                >
                  vignaniit.edu.in
                </a>{' '}
                for official VIIT campus photography.
              </span>
            </div>
            <span className="shrink-0 font-mono text-[11px] text-cyan-300">
              Scene {activeSceneIndex + 1}/{PANORAMA_SCENES.length} · {activeScene.hotspots.length} Hotspots
            </span>
          </div>
        </div>
      </section>

      {/* Campus Exploration Gallery (All 9 Stitched Panoramas + Previews) */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 pt-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-brand-blue">
              Panorama Gallery
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Jump Between Campus Viewpoints
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select any of the 9 stitched campus panoramas or interactive previews below to load it in the viewer above.
            </p>
          </div>

          {/* Filter pills */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setGalleryFilter('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                galleryFilter === 'all'
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-brand-cyan'
              }`}
            >
              All Views ({PANORAMA_SCENES.length})
            </button>
            {galleryCategories.map((cat) => {
              const meta = CATEGORIES[cat];
              const active = galleryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGalleryFilter(cat)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-all ${
                    active
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-brand-cyan'
                  }`}
                >
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredScenes.map((scene) => {
            const building = buildingMap[scene.buildingId];
            const catMeta = building ? CATEGORIES[building.category] : CATEGORIES.library;
            const CatIcon = getCategoryIcon(building?.category ?? 'library');
            const isCurrent = scene.id === activeScene.id;

            return (
              <article
                key={scene.id}
                onClick={() => selectScene(scene.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') selectScene(scene.id);
                }}
                className={`group flex flex-col rounded-2xl bg-white border overflow-hidden cursor-pointer transition-all duration-300 ${
                  isCurrent
                    ? 'border-brand-cyan ring-4 ring-cyan-500/15 shadow-glass'
                    : 'border-slate-200/80 shadow-sm hover:shadow-glass hover:border-brand-cyan/70'
                }`}
              >
                <div className="relative h-48 overflow-hidden bg-navy-900">
                  <img
                    src={scene.imageUrl}
                    alt={scene.title}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/images/campus-overview.jpg';
                    }}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />

                  <span
                    className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow"
                    style={{ backgroundColor: `${catMeta.color}eb` }}
                  >
                    <CatIcon className="h-3 w-3" />
                    {catMeta.shortLabel}
                  </span>

                  <span className="absolute top-3 right-3 rounded-full bg-navy-950/75 border border-white/20 px-2.5 py-1 text-[10px] font-bold text-amber-300 backdrop-blur-md">
                    {isCurrent
                      ? 'Viewing Now'
                      : scene.viewerMode === 'horizontal-panorama'
                        ? 'Stitched Panorama'
                        : 'Simulated 360°'}
                  </span>

                  <div className="absolute bottom-3 left-3.5 right-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                      {scene.locationTag}
                    </p>
                    <h3 className="font-display text-base font-bold text-white leading-tight mt-0.5">
                      {scene.title}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {scene.description}
                  </p>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <MapPin className="h-3.5 w-3.5 text-brand-blue" />
                      {scene.hotspots.length} hotspots
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                      {scene.viewerMode === 'horizontal-panorama' ? 'Panorama' : 'Demo View'}
                    </span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectScene(scene.id);
                      }}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                        isCurrent
                          ? 'bg-cyan-500 text-navy-950'
                          : 'bg-navy-900 hover:bg-brand-blue text-white'
                      }`}
                    >
                      <Compass className="h-3.5 w-3.5" />
                      {isCurrent
                        ? 'Active Scene'
                        : scene.viewerMode === 'horizontal-panorama'
                          ? 'View Panorama'
                          : 'Open 360° View'}
                    </button>
                    {scene.buildingId && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/map?dest=${scene.buildingId}`);
                        }}
                        className="inline-flex items-center justify-center rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-brand-blue border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition-colors"
                        title="Route to this location on map"
                        aria-label={`Route to ${scene.title}`}
                      >
                        <Navigation className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      {/* Interactive Aerial Campus Overview Map */}
      <section
        ref={overviewRef}
        id="aerial-overview-map"
        className="mx-auto max-w-[1440px] px-4 sm:px-6 pt-12 scroll-mt-20"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-brand-blue">
              Interactive Aerial Overview
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Explore Our Campus — All {CAMPUS_BUILDINGS.length} Locations
            </h2>
            <p className="mt-1 text-sm text-slate-500 max-w-2xl">
              Tap any of the 12 pinned markers on the campus aerial overview—or the unplaced locations awaiting manual positioning below it—to inspect existing details, uploaded photographs, and jump straight to the Leaflet route planner or campus panoramas.
            </p>
          </div>
          <Link
            to="/map"
            className="self-start md:self-auto inline-flex items-center gap-1.5 rounded-xl bg-navy-900 hover:bg-brand-blue px-4 py-2 text-xs font-bold text-white transition-colors"
          >
            <Map className="h-3.5 w-3.5 text-cyan-300" />
            Open Leaflet Route Map
          </Link>
        </div>

        <CampusOverviewMap
          initialLocationId={searchParams.get('loc') || 'adm'}
          onOpenScene={(id) => selectScene(id)}
        />
      </section>

      {/* Under Development — Upcoming Campus Experiences (clearly separated from live locations) */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 pt-12">
        <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                <Clock className="h-3 w-3 text-brand-blue" />
                Under Development
              </span>
              <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-slate-900">
                Upcoming Campus Data &amp; Experiences
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-2xl">
                Features awaiting field GPS survey or official layouts. Live campus locations and working routes above remain unaffected.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {UPCOMING_CAMPUS_FEATURES.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-slate-50 border border-slate-200/90 p-4 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-blue">
                      {item.category}
                    </span>
                    <span className="rounded-full bg-amber-100 border border-amber-200 px-2 py-0.5 text-[9.5px] font-bold text-amber-900">
                      {item.status}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-900 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[11.5px] text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mt-14">
        <PrototypeFooter />
      </div>
    </div>
  );
};

export default Campus360Explorer;
