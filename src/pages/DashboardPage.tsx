import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Building2, Clock, Compass, Heart, Info, Layers, MapPin, Navigation, Route, Sparkles, WifiOff } from 'lucide-react';
import { CampusMap } from '../components/CampusMap';
import { LocationDetailsPanel } from '../components/LocationDetailsPanel';
import { RoutePlannerPanel } from '../components/RoutePlannerPanel';
import { SearchBar } from '../components/SearchBar';
import { UseMyLocationPanel } from '../components/UseMyLocationPanel';
import { useCampusData } from '../context/CampusDataContext';
import { CAMPUS_META, CATEGORIES, CATEGORY_LIST } from '../data/campusData';
import { useVoiceNavigation } from '../hooks/useVoiceNavigation';
import { getCategoryIcon } from '../lib/icons';
import { computeCampusRoute } from '../lib/pathfinding';
import {
  getFavoriteLocationIds,
  getRecentLocationIds,
  subscribeVisitorPrefs,
} from '../lib/visitorPrefs';
import { CampusBuilding, LocationCategory } from '../types/campus';

type SidebarTab = 'explore' | 'details' | 'route';

interface DashboardPageProps {
  defaultTab?: SidebarTab;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ defaultTab = 'explore' }) => {
  const [searchParams] = useSearchParams();
  const { buildings } = useCampusData();
  const [tab, setTab] = useState<SidebarTab>(defaultTab);
  const [mobileView, setMobileView] = useState<'sidebar' | 'map'>(defaultTab === 'route' ? 'map' : 'sidebar');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<LocationCategory | 'all'>('all');
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [sourceId, setSourceId] = useState('hst-s');
  const [destId, setDestId] = useState('');
  const [activeSourceId, setActiveSourceId] = useState('');
  const [activeDestId, setActiveDestId] = useState('');
  const [routeFitKey, setRouteFitKey] = useState(0);
  const [resetMapKey, setResetMapKey] = useState(0);
  const [routeValidationError, setRouteValidationError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => getFavoriteLocationIds());
  const [recentIds, setRecentIds] = useState<string[]>(() => getRecentLocationIds());

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const unsub = subscribeVisitorPrefs(() => {
      setFavoriteIds(getFavoriteLocationIds());
      setRecentIds(getRecentLocationIds());
    });
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      unsub();
    };
  }, []);

  const handleSelectStartFromGps = (newStartId: string) => {
    setSourceId(newStartId);
    setRouteValidationError(null);
    // Preserve selected destination and recalculate active route automatically if one is open
    if (activeDestId && activeDestId !== newStartId) {
      voiceNav.stop();
      setActiveSourceId(newStartId);
      setRouteFitKey((k) => k + 1);
    }
  };

  const commitRoute = (from: string, to: string, options?: { openMapOnMobile?: boolean }) => {
    if (!from || !to) {
      setRouteValidationError('Please select both a starting location and a destination.');
      return;
    }
    if (from === to) {
      setRouteValidationError('Please select two different locations to find a route.');
      return;
    }
    setRouteValidationError(null);
    setSourceId(from);
    setDestId(to);
    setActiveSourceId(from);
    setActiveDestId(to);
    setRouteFitKey((k) => k + 1);
    if (buildings.some((b) => b.id === to)) {
      setSelectedBuildingId(to);
    }
    setTab('route');
    if (options?.openMapOnMobile) {
      setMobileView('map');
    }
  };

  // Support deep linking from Directory / Demo Guide / Ask VIIT / QR Codes:
  // - /map?from=hst-s&to=lib  → opens Route Planner with active route
  // - /map?dest=lib           → opens location card + marker focus with one-tap Directions
  useEffect(() => {
    const dest = searchParams.get('dest') || searchParams.get('to');
    const from = searchParams.get('from');
    const hasValidFrom = Boolean(from && buildings.some((b) => b.id === from));
    const hasValidDest = Boolean(dest && buildings.some((b) => b.id === dest));

    if (hasValidFrom && hasValidDest && from && dest) {
      setSourceId(from);
      setDestId(dest);
      setActiveSourceId(from);
      setActiveDestId(dest);
      setRouteValidationError(null);
      setRouteFitKey((k) => k + 1);
      setSelectedBuildingId(dest);
      setTab('route');
      setMobileView('map');
      return;
    }

    if (hasValidDest && dest) {
      const defaultStart = dest === 'hst-s' ? 'adm' : 'hst-s';
      setSourceId(defaultStart);
      setDestId(dest);
      setActiveSourceId('');
      setActiveDestId('');
      setRouteValidationError(null);
      setSelectedBuildingId(dest);
      setTab('details');
      setMobileView('sidebar');
      return;
    }

    if (hasValidFrom && from) {
      setSourceId(from);
    }
  }, [searchParams, buildings]);

  const selectedBuilding = useMemo(
    () => buildings.find((b) => b.id === selectedBuildingId) ?? null,
    [buildings, selectedBuildingId]
  );

  const filteredBuildings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return buildings.filter((b) => {
      if (activeCategory !== 'all' && b.category !== activeCategory) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.shortCode.toLowerCase().includes(q) ||
        CATEGORIES[b.category].label.toLowerCase().includes(q) ||
        b.facilities.some((f) => f.toLowerCase().includes(q)) ||
        b.rooms.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [buildings, searchQuery, activeCategory]);

  const route = useMemo(() => {
    const start = buildings.find((b) => b.id === activeSourceId);
    const end = buildings.find((b) => b.id === activeDestId);
    if (!start || !end) return null;
    return computeCampusRoute(start, end);
  }, [buildings, activeSourceId, activeDestId]);

  const voiceNav = useVoiceNavigation(route);

  const handleSelectBuilding = (b: CampusBuilding) => {
    setSelectedBuildingId(b.id);
    setTab('details');
  };

  const handleRouteTo = (targetId: string) => {
    const nextSource = !sourceId || sourceId === targetId ? (targetId === 'adm' ? 'lib' : 'adm') : sourceId;
    commitRoute(nextSource, targetId, { openMapOnMobile: true });
  };

  const handleFindRoute = () => {
    voiceNav.stop();
    commitRoute(sourceId, destId);
  };

  const handleSwap = () => {
    const nextSource = destId;
    const nextDest = sourceId;
    setSourceId(nextSource);
    setDestId(nextDest);
    setRouteValidationError(null);
    if (activeSourceId && activeDestId && nextSource && nextDest && nextSource !== nextDest) {
      voiceNav.stop();
      setActiveSourceId(nextSource);
      setActiveDestId(nextDest);
      setRouteFitKey((k) => k + 1);
    }
  };

  const handleResetRoute = () => {
    voiceNav.stop();
    setSourceId('');
    setDestId('');
    setActiveSourceId('');
    setActiveDestId('');
    setRouteValidationError(null);
    setResetMapKey((k) => k + 1);
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-4rem)] w-full overflow-hidden bg-slate-100">
      {/* Mobile Switcher */}
      <div role="tablist" aria-label="Switch between panel and campus map" className="lg:hidden flex items-center gap-2 p-2.5 bg-white border-b border-slate-200 shrink-0">
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'sidebar'}
          onClick={() => setMobileView('sidebar')}
          className={`flex-1 min-h-[42px] rounded-xl py-2 text-xs font-bold transition-all ${
            mobileView === 'sidebar' ? 'bg-navy-900 text-white shadow-sm' : 'bg-slate-100 text-slate-700'
          }`}
        >
          Dashboard &amp; Panel
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'map'}
          onClick={() => setMobileView('map')}
          className={`flex-1 min-h-[42px] rounded-xl py-2 text-xs font-bold transition-all ${
            mobileView === 'map' ? 'bg-navy-900 text-white shadow-sm' : 'bg-slate-100 text-slate-700'
          }`}
        >
          Campus Map
        </button>
      </div>

      {/* Left Modern Sidebar */}
      <aside
        className={`${
          mobileView === 'sidebar' ? 'flex' : 'hidden'
        } lg:flex flex-col w-full lg:w-[420px] xl:w-[450px] shrink-0 h-full bg-slate-50 border-r border-slate-200/90 overflow-hidden z-10`}
      >
        {/* Tab Bar */}
        <div role="tablist" aria-label="Sidebar sections" className="flex items-center gap-1 p-2.5 bg-white border-b border-slate-200/80 shrink-0">
          {[
            { id: 'explore', label: 'Explore', icon: Building2 },
            { id: 'details', label: selectedBuilding ? selectedBuilding.shortCode : 'Details', icon: MapPin },
            { id: 'route', label: 'Directions', icon: Route },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id as SidebarTab)}
                className={`flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                  active ? 'bg-navy-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {item.id === 'route' && route?.found && (
                  <span aria-label="Active route" className="h-2 w-2 rounded-full bg-cyan-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-hidden p-3">
          {tab === 'details' && selectedBuilding ? (
            <LocationDetailsPanel
              building={selectedBuilding}
              onClose={() => {
                setSelectedBuildingId(null);
                setTab('explore');
              }}
              onSetSource={(id) => {
                setSourceId(id);
                setTab('route');
              }}
              onGetDirections={(id) => handleRouteTo(id)}
              onSelectBuilding={(b) => handleSelectBuilding(b)}
            />
          ) : tab === 'details' ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-brand-blue">
                <MapPin className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-slate-900">Select a Campus Marker</p>
              <p className="mt-1 text-xs text-slate-500 max-w-xs">
                Click any building on the map to inspect its hours, facilities, rooms, and walking directions.
              </p>
              <button
                type="button"
                onClick={() => setTab('explore')}
                className="mt-4 rounded-xl bg-navy-900 hover:bg-brand-blue px-4 py-2 text-xs font-bold text-white transition-colors"
              >
                Browse All Locations
              </button>
            </div>
          ) : tab === 'route' ? (
            <RoutePlannerPanel
              sourceId={sourceId}
              destId={destId}
              activeSourceId={activeSourceId}
              activeDestId={activeDestId}
              onSourceChange={(id) => {
                setSourceId(id);
                setRouteValidationError(null);
              }}
              onDestChange={(id) => {
                setDestId(id);
                setRouteValidationError(null);
              }}
              onFindRoute={handleFindRoute}
              onSwap={handleSwap}
              onReset={handleResetRoute}
              onQuickPreset={(fromId, toId) => {
                voiceNav.stop();
                commitRoute(fromId, toId);
              }}
              onViewMap={() => setMobileView('map')}
              route={route}
              validationError={routeValidationError}
              voiceNav={voiceNav}
            />
          ) : (
            <div className="h-full overflow-y-auto pr-1 space-y-4 pb-6">
              {/* Hero Welcome Card */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-4 text-white shadow-glass">
                <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-cyan-500/20 blur-2xl" />
                <div className="absolute -left-6 -bottom-6 h-24 w-24 rounded-full bg-blue-600/25 blur-2xl" />
                <div className="relative">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      <Sparkles className="h-3 w-3" />
                      VIIT Duvvada · Visakhapatnam
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        to="/explore?view=overview"
                        className="inline-flex items-center gap-1 rounded-full bg-cyan-400/20 hover:bg-cyan-400/35 border border-cyan-300/35 px-2 py-0.5 text-[10px] font-bold text-cyan-200 transition-colors"
                      >
                        <MapPin className="h-2.5 w-2.5" />
                        Aerial Map
                      </Link>
                      <Link
                        to="/about"
                        className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-2 py-0.5 text-[10px] font-bold text-cyan-100 transition-colors"
                      >
                        <Info className="h-2.5 w-2.5" />
                        Demo Guide
                      </Link>
                    </div>
                  </div>
                  <h1 className="mt-2.5 font-display text-lg sm:text-xl font-bold leading-tight">
                    VIIT Smart Campus Navigator
                  </h1>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {CAMPUS_META.name} — interactive map, A* walking routes, voice guidance, simulated 360° previews &amp; Ask VIIT assistant.
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2 pt-2.5 border-t border-white/10 text-center">
                    <div>
                      <p className="font-display text-sm font-bold text-white">{buildings.length}</p>
                      <p className="text-[10px] text-slate-400">Mapped Pins</p>
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold text-cyan-300">360°</p>
                      <p className="text-[10px] text-slate-400">Simulated Tour</p>
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold text-white">Voice</p>
                      <p className="text-[10px] text-slate-400">Guided Steps</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Offline Connectivity Banner */}
              {!isOnline && (
                <div role="status" className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-[11px] font-semibold text-amber-950 flex items-center gap-2">
                  <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>You&apos;re offline — room search, routes, and saved details still work; live map tiles &amp; Street View need internet.</span>
                </div>
              )}

              {/* Search Bar (Type or Speak a Room / Building) */}
              <div className="space-y-2">
                <SearchBar
                  query={searchQuery}
                  onQueryChange={setSearchQuery}
                  activeCategory={activeCategory}
                  defaultStartId={sourceId || 'hst-s'}
                  onSelectBuilding={(b) => {
                    handleSelectBuilding(b);
                    if (window.innerWidth < 1024) setMobileView('map');
                  }}
                  onRouteToBuilding={(b) => handleRouteTo(b.id)}
                />
                <UseMyLocationPanel
                  buildings={buildings}
                  currentStartId={sourceId}
                  onSelectStart={handleSelectStartFromGps}
                  onHighlightBuilding={(id) => setSelectedBuildingId(id)}
                  tone="light"
                />
              </div>

              {/* Popular One-Tap Destinations (verified routable rooms only) */}
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Popular Destinations
                </h2>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { code: 'G-02', label: 'Central Library', to: `/navigate?from=${encodeURIComponent(sourceId || 'hst-s')}&room=f2-g02`, floor: 'F2' },
                    { code: 'G-03', label: 'Aryabatta Center', to: `/navigate?from=${encodeURIComponent(sourceId || 'hst-s')}&room=f3-g03`, floor: 'F3' },
                    { code: 'G-04', label: 'Abdul Kalam', to: `/navigate?from=${encodeURIComponent(sourceId || 'hst-s')}&room=f4-g04`, floor: 'F4' },
                    { code: 'C-12', label: 'Admin Office', to: `/navigate?from=${encodeURIComponent(sourceId || 'hst-s')}&room=f1-c12`, floor: 'F1' },
                  ].map((item) => (
                    <Link
                      key={item.code}
                      to={item.to}
                      className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 px-2.5 py-2 transition-colors"
                    >
                      <span className="rounded-md bg-indigo-600 px-1.5 py-0.5 text-[9.5px] font-extrabold font-mono text-white shrink-0">
                        {item.code}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[11px] font-bold text-slate-800">
                        {item.label}
                      </span>
                      <Layers aria-hidden="true" className="h-3 w-3 text-indigo-500 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* First-Time Visitor Quick Guide & Panoramas */}
              <div className="rounded-2xl bg-white border border-slate-200 p-3 space-y-2 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    New to VIIT? Visitor Quick Guide
                  </p>
                  <Link to="/qr-codes" className="text-[10.5px] font-bold text-brand-blue hover:underline">
                    Website QR →
                  </Link>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">
                  Type or speak any room number (like <strong>G-02</strong>) or place — no building codes needed.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <Link
                    to="/explore/main-gate-panorama"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 px-2 py-1 text-[10.5px] font-bold text-emerald-900"
                  >
                    <Compass className="h-3 w-3" />
                    Main Gate
                  </Link>
                  <Link
                    to="/explore/canteen-panorama"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 px-2 py-1 text-[10.5px] font-bold text-emerald-900"
                  >
                    <Compass className="h-3 w-3" />
                    Canteen
                  </Link>
                  <Link
                    to="/explore/library-panorama"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 px-2 py-1 text-[10.5px] font-bold text-emerald-900"
                  >
                    <Compass className="h-3 w-3" />
                    Library
                  </Link>
                  <Link
                    to="/explore"
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 border border-slate-200 hover:bg-slate-200 px-2 py-1 text-[10.5px] font-bold text-slate-700"
                  >
                    All 9 Panoramas →
                  </Link>
                </div>
              </div>

              {/* Saved Favorites & Recently Viewed (shown only once user has items) */}
              {(favoriteIds.length > 0 || recentIds.length > 0) && (
                <div className="space-y-2">
                  {favoriteIds.length > 0 && (
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700 inline-flex items-center gap-1 mb-1">
                        <Heart className="h-3 w-3 fill-current" />
                        Saved Favorites
                      </p>
                      <div className="flex gap-1.5 overflow-x-auto pb-1">
                        {favoriteIds
                          .map((id) => buildings.find((b) => b.id === id))
                          .filter((b): b is CampusBuilding => Boolean(b))
                          .map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => handleSelectBuilding(b)}
                              className="shrink-0 rounded-xl bg-rose-50 border border-rose-200 hover:border-rose-400 px-2.5 py-1.5 text-[11px] font-bold text-rose-900"
                            >
                              {b.name}
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                  {recentIds.length > 0 && (
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1 mb-1">
                        <Clock className="h-3 w-3" />
                        Recently Viewed
                      </p>
                      <div className="flex gap-1.5 overflow-x-auto pb-1">
                        {recentIds
                          .map((id) => buildings.find((b) => b.id === id))
                          .filter((b): b is CampusBuilding => Boolean(b))
                          .map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => handleSelectBuilding(b)}
                              className="shrink-0 rounded-xl bg-white border border-slate-200 hover:border-brand-cyan px-2.5 py-1.5 text-[11px] font-semibold text-slate-700"
                            >
                              {b.name}
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Category Filter Chips */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Filter by Category
                  </h2>
                  {activeCategory !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setActiveCategory('all')}
                      className="text-[11px] font-bold text-brand-blue hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-all ${
                      activeCategory === 'all'
                        ? 'bg-navy-900 text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    All ({buildings.length})
                  </button>
                  {CATEGORY_LIST.map((catId) => {
                    const meta = CATEGORIES[catId];
                    const Icon = getCategoryIcon(catId);
                    const active = activeCategory === catId;
                    return (
                      <button
                        key={catId}
                        type="button"
                        onClick={() => setActiveCategory(active ? 'all' : catId)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold border transition-all ${
                          active
                            ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-brand-cyan'
                        }`}
                      >
                        <Icon className="h-3 w-3" style={{ color: active ? '#22d3ee' : meta.color }} />
                        <span>{meta.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Route Button */}
              <button
                type="button"
                onClick={() => setTab('route')}
                className="w-full flex items-center justify-between rounded-2xl bg-gradient-to-r from-brand-blue to-brand-cyan p-3 text-white shadow-sm hover:brightness-105 transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                    <Navigation className="h-4 w-4" />
                  </div>
                  <div className="text-left leading-tight">
                    <p className="text-xs font-bold">Plan a Walking Route</p>
                    <p className="text-[10px] text-blue-50/90">Distance, time &amp; step-by-step path</p>
                  </div>
                </div>
                <span className="rounded-lg bg-white/20 px-2 py-1 text-[10px] font-bold">Open</span>
              </button>

              {/* Filtered Locations List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Campus Locations ({filteredBuildings.length})
                  </h2>
                </div>
                {filteredBuildings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
                    <p className="text-xs font-bold text-slate-700">No buildings match your filter</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveCategory('all');
                      }}
                      className="mt-2 text-xs font-bold text-brand-blue hover:underline"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredBuildings.map((b) => {
                      const meta = CATEGORIES[b.category];
                      const Icon = getCategoryIcon(b.category);
                      const isSel = b.id === selectedBuildingId;
                      return (
                        <div
                          key={b.id}
                          onClick={() => {
                            handleSelectBuilding(b);
                            if (window.innerWidth < 1024) setMobileView('map');
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSelectBuilding(b);
                          }}
                          className={`group flex items-center gap-3 rounded-xl border p-2.5 cursor-pointer transition-all ${
                            isSel
                              ? 'bg-blue-50 border-brand-cyan shadow-sm'
                              : 'bg-white border-slate-200/80 hover:border-brand-cyan hover:shadow-sm'
                          }`}
                        >
                          <div className="relative h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            <img
                              src={b.imageUrl}
                              alt={b.name}
                              loading="lazy"
                              onError={(e) => {
                                const img = e.currentTarget as HTMLImageElement;
                                if (!img.dataset.fallbackApplied) {
                                  img.dataset.fallbackApplied = '1';
                                  img.src = '/images/campus-overview.jpg';
                                }
                              }}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-xs font-bold text-slate-900">{b.name}</p>
                            </div>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                              <Icon className="h-3 w-3 shrink-0" style={{ color: meta.color }} />
                              <span>
                                {meta.shortLabel} · {b.floors > 0 ? `${b.floors} floors` : b.capacity}
                              </span>
                            </p>
                          </div>
                          {b.entryNodeId ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRouteTo(b.id);
                              }}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-brand-blue hover:bg-brand-blue hover:text-white transition-colors"
                              title={`Directions to ${b.name}`}
                              aria-label={`Get directions to ${b.name}`}
                            >
                              <Navigation className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 border border-amber-200 text-amber-700"
                              title="Walking Route Unavailable – Field Verification Pending"
                              aria-label="Walking Route Unavailable – Field Verification Pending"
                            >
                              <Clock className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Right Interactive Map */}
      <main
        className={`${
          mobileView === 'map' ? 'block' : 'hidden'
        } lg:block relative flex-1 h-full min-h-[420px]`}
      >
        <CampusMap
          selectedBuildingId={selectedBuildingId}
          activeCategory={activeCategory}
          route={route}
          sourceId={activeSourceId}
          destId={activeDestId}
          routeFitKey={routeFitKey}
          resetMapKey={resetMapKey}
          onResetRoute={handleResetRoute}
          onSelectBuilding={(b) => handleSelectBuilding(b)}
          voiceNav={voiceNav}
        />
      </main>
    </div>
  );
};
