import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Compass, ExternalLink, Heart, Layers, MapPin, Navigation, Search, Share2, Users } from 'lucide-react';
import { PrototypeFooter } from '../components/PrototypeFooter';
import { useCampusData } from '../context/CampusDataContext';
import {
  CAMPUS_META,
  CATEGORIES,
  CATEGORY_LIST,
} from '../data/campusData';
import {
  ALL_DISCOVERED_ASSETS,
  GLOBAL_FALLBACK_IMAGE,
  getImageIntegrationSummary,
  resolveLocationImage,
} from '../data/imageManifest';
import { getCategoryIcon } from '../lib/icons';
import { getPanoramaByBuildingId } from '../data/panoramaData';
import {
  buildAbsoluteLocationUrl,
  getFavoriteLocationIds,
  shareOrCopyText,
  subscribeVisitorPrefs,
  toggleFavoriteLocation,
} from '../lib/visitorPrefs';
import { LocationCategory } from '../types/campus';

export const LocationsPage: React.FC = () => {
  const { buildings } = useCampusData();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<LocationCategory | 'all'>('all');
  const [favorites, setFavorites] = useState<string[]>(() => getFavoriteLocationIds());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  React.useEffect(() => {
    return subscribeVisitorPrefs(() => setFavorites(getFavoriteLocationIds()));
  }, []);
  const imageSummary = getImageIntegrationSummary();
  const mappedIds = useMemo(() => new Set(buildings.map((b) => b.id)), [buildings]);
  const unmappedHotspots = ALL_DISCOVERED_ASSETS.filter(
    (a) =>
      ['ground-2', 'ground-3', 'ground-4', 'temple', 'parking-area'].includes(a.locationId) &&
      !mappedIds.has(a.locationId)
  );

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return buildings.filter((b) => {
      if (category !== 'all' && b.category !== category) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.shortCode.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.facilities.some((f) => f.toLowerCase().includes(q)) ||
        b.rooms.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [buildings, query, category]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-14">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white py-10 px-4 sm:px-6 border-b border-white/10">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
                {CAMPUS_META.name} · Directory
              </p>
              <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold">
                Campus Buildings &amp; Facilities
              </h1>
              <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
                Browse all {buildings.length} VIIT campus locations on the map (cross-checked with the official map, geotagged PDF &amp; OSM; Cafeteria, Mech/Civil Labs &amp; Temple approximate){unmappedHotspots.length > 0 ? ` plus ${unmappedHotspots.length} additional Explore Our Campus hotspots` : ''}. Images: <span className="text-sky-200 font-semibold">{imageSummary.localUploadedCount} local uploaded (permission pending)</span> · <span className="text-cyan-200 font-semibold">{imageSummary.approvedCount} approved</span>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start">
              <Link
                to="/explore?view=overview"
                className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500 hover:bg-cyan-400 px-3.5 py-1.5 text-xs font-bold text-navy-950 transition-colors"
              >
                <MapPin className="h-3.5 w-3.5" />
                Aerial Overview Map
              </Link>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-semibold text-cyan-200">
                <MapPin className="h-3.5 w-3.5" />
                {CAMPUS_META.demoCoordsLabel}
              </div>
            </div>
          </div>

          {/* Search & Category Filter */}
          <div className="mt-6 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search buildings, rooms, or facilities..."
                className="w-full rounded-xl bg-white/10 border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400 focus:bg-white/15 transition-all"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCategory('all')}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                  category === 'all' ? 'bg-cyan-500 text-navy-950' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                All
              </button>
              {CATEGORY_LIST.map((catId) => {
                const meta = CATEGORIES[catId];
                const active = category === catId;
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => setCategory(catId)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                      active ? 'bg-cyan-500 text-navy-950' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    {meta.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Cards Grid */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-8">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-sm font-bold text-slate-800">No campus locations found</p>
            <p className="mt-1 text-xs text-slate-500">Try clearing your search or selecting another category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((b) => {
              const meta = CATEGORIES[b.category];
              const Icon = getCategoryIcon(b.category);
              const imgMeta = resolveLocationImage(b.id);
              return (
                <article
                  key={b.id}
                  className="group flex flex-col rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-glass hover:border-brand-cyan/60 overflow-hidden transition-all duration-300"
                >
                  <div className="relative h-44 overflow-hidden bg-navy-900">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 animate-pulse bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900"
                    />
                    <img
                      src={b.imageUrl}
                      alt={b.name}
                      loading="lazy"
                      onLoad={(e) => {
                        e.currentTarget.classList.remove('opacity-0');
                        e.currentTarget.classList.add('opacity-100');
                      }}
                      onError={(e) => {
                        const img = e.currentTarget as HTMLImageElement;
                        if (!img.dataset.fallbackApplied) {
                          img.dataset.fallbackApplied = '1';
                          img.src = imgMeta.fallbackSrc || GLOBAL_FALLBACK_IMAGE;
                        }
                        img.classList.remove('opacity-0');
                        img.classList.add('opacity-100');
                      }}
                      className="relative h-full w-full object-cover opacity-0 transition-all duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/20 to-transparent" />
                    <span
                      className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold text-white shadow"
                      style={{ backgroundColor: `${meta.color}e6` }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {meta.shortLabel}
                    </span>
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[9.5px] font-bold backdrop-blur-sm border ${
                          imgMeta.isOfficial
                            ? 'bg-emerald-500/90 text-white border-emerald-300/60'
                            : imgMeta.isLocalPhoto
                              ? 'bg-sky-500/90 text-white border-sky-200/70'
                              : 'bg-amber-500/90 text-navy-950 border-amber-300/60'
                        }`}
                      >
                        {imgMeta.isOfficial
                          ? 'Official'
                          : imgMeta.isLocalPhoto
                            ? 'Local Photo'
                            : 'Simulated'}
                      </span>
                      <span className="rounded-lg bg-navy-950/75 border border-white/20 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                        {b.shortCode}
                      </span>
                    </div>
                    <h2 className="absolute bottom-3 left-3.5 right-3.5 font-display text-lg font-bold text-white leading-tight">
                      {b.name}
                    </h2>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{b.description}</p>

                    <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-500 font-medium">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5 text-brand-blue" />
                        {b.floors > 0 ? `${b.floors} floors` : 'Verified Landmark'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-brand-blue" />
                        {b.capacity}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-medium">
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>{b.openingHours}</span>
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          b.entryNodeId
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-amber-50 border-amber-300 text-amber-900'
                        }`}
                      >
                        {b.entryNodeId ? 'Verified Path' : 'Path Pending'}
                      </span>
                    </div>

                    {!b.entryNodeId && (
                      <p className="mt-2 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[10.5px] font-semibold text-amber-950">
                        Walking Route Unavailable – Field Verification Pending
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1">
                      {b.facilities.slice(0, 4).map((f) => (
                        <span
                          key={f}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                        >
                          {f}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto pt-4 flex items-center gap-1.5">
                      <Link
                        to={b.entryNodeId ? `/map?from=hst-s&to=${b.id}` : `/map?dest=${b.id}`}
                        className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                          b.entryNodeId
                            ? 'bg-navy-900 hover:bg-brand-blue text-white'
                            : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                        }`}
                      >
                        {b.entryNodeId ? (
                          <>
                            <Navigation className="h-3.5 w-3.5" />
                            Navigate
                          </>
                        ) : (
                          <>
                            <MapPin className="h-3.5 w-3.5" />
                            View Details
                          </>
                        )}
                      </Link>
                      {(() => {
                        const pano = getPanoramaByBuildingId(b.id);
                        if (!pano) return null;
                        return (
                          <Link
                            to={`/explore/${pano.id}`}
                            className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-2.5 py-2 text-[11px] font-bold text-white transition-colors"
                            title={`View ${pano.title} Panorama`}
                          >
                            <Compass className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Panorama</span>
                          </Link>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => toggleFavoriteLocation(b.id)}
                        aria-label={favorites.includes(b.id) ? `Remove ${b.name} from favorites` : `Save ${b.name} to favorites`}
                        aria-pressed={favorites.includes(b.id)}
                        className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border transition-colors ${
                          favorites.includes(b.id)
                            ? 'bg-rose-50 border-rose-300 text-rose-600'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-rose-300'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${favorites.includes(b.id) ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const url = buildAbsoluteLocationUrl(b.id, b.entryNodeId ? 'hst-s' : undefined);
                          const res = await shareOrCopyText(b.name, `${b.name} — VIIT Smart Campus Navigator`, url);
                          if (res !== 'failed') {
                            setCopiedId(b.id);
                            window.setTimeout(() => setCopiedId((prev) => (prev === b.id ? null : prev)), 1500);
                          }
                        }}
                        aria-label={`Share ${b.name} link`}
                        title="Share location link"
                        className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:border-brand-cyan text-slate-600 transition-colors"
                      >
                        {copiedId === b.id ? (
                          <span className="text-[9px] font-bold text-emerald-700">OK</span>
                        ) : (
                          <Share2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Additional Verified Unmapped VIIT Landmarks (honest omission of fake GPS pins) */}
        {unmappedHotspots.length > 0 && (
        <section className="mt-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                Unmapped Verified Landmarks
              </span>
              <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
                Additional VIIT Campus Zones (No Fabricated GPS Pins)
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                These landmarks exist on VIIT campus pages, but their exact coordinates have not yet been surveyed—so we list them honestly without guessing map positions.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {unmappedHotspots.map((asset) => {
              const imgMeta = resolveLocationImage(asset.locationId);
              return (
                <div
                  key={asset.id}
                  className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-sm flex flex-col justify-between"
                >
                  {(imgMeta.isOfficial || imgMeta.isLocalPhoto) && (
                    <div className="relative aspect-video w-full overflow-hidden bg-navy-900">
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 animate-pulse bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900"
                      />
                      <img
                        src={imgMeta.src}
                        alt={asset.locationName}
                        loading="lazy"
                        onLoad={(e) => {
                          e.currentTarget.classList.remove('opacity-0');
                          e.currentTarget.classList.add('opacity-100');
                        }}
                        onError={(e) => {
                          const img = e.currentTarget as HTMLImageElement;
                          if (!img.dataset.fallbackApplied) {
                            img.dataset.fallbackApplied = '1';
                            img.src = GLOBAL_FALLBACK_IMAGE;
                          }
                          img.classList.remove('opacity-0');
                          img.classList.add('opacity-100');
                        }}
                        className="relative h-full w-full object-cover opacity-0 transition-opacity duration-500"
                      />
                    </div>
                  )}
                  <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-block rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-brand-blue">
                          {asset.hotspotPercent
                            ? `Official Map Hotspot (${asset.hotspotPercent.x}%, ${asset.hotspotPercent.y}%)`
                            : 'Official Campus Zone'}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            imgMeta.isOfficial
                              ? 'bg-emerald-100 text-emerald-800'
                              : imgMeta.isLocalPhoto
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {imgMeta.isOfficial
                            ? 'Official Photo'
                            : imgMeta.isLocalPhoto
                              ? 'Local Photo'
                              : 'Photo Pending'}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                        {asset.locationName}
                      </h3>
                      <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
                        {imgMeta.isOfficial || imgMeta.isLocalPhoto
                          ? imgMeta.attribution
                          : `Recognized on VIIT Explore Our Campus map. Target file: public/images/official/${asset.officialFilename}. Exact GPS coordinates pending survey.`}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Link
                        to={`/explore?view=overview&loc=${asset.locationId}`}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-navy-900 hover:text-brand-blue transition-colors"
                      >
                        <MapPin className="h-3 w-3 text-brand-cyan" />
                        View on Aerial Map
                      </Link>
                      <a
                        href={asset.sourcePage}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue hover:underline"
                      >
                        Official Source
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        )}
      </div>
      <div className="mt-14">
        <PrototypeFooter />
      </div>
    </div>
  );
};
