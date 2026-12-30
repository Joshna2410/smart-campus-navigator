import React, { useMemo, useState } from 'react';
import { Clock, MapPin, Navigation, Route, Search } from 'lucide-react';
import { useCampusData } from '../context/CampusDataContext';
import { CATEGORIES, CATEGORY_LIST, haversineMeters } from '../data/campusData';
import { getCategoryIcon } from '../lib/icons';
import { formatDistance } from '../lib/pathfinding';
import { CampusBuilding, LocationCategory } from '../types/campus';

interface NearbyFacilitiesSectionProps {
  origin: CampusBuilding;
  onSelectBuilding: (building: CampusBuilding) => void;
  onRouteToBuilding: (buildingId: string) => void;
}

export const NearbyFacilitiesSection: React.FC<NearbyFacilitiesSectionProps> = ({
  origin,
  onSelectBuilding,
  onRouteToBuilding,
}) => {
  const { buildings } = useCampusData();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<LocationCategory | 'all'>('all');
  const [showAll, setShowAll] = useState(false);

  const originHasCoords =
    Number.isFinite(origin.latitude) && Number.isFinite(origin.longitude);

  const rankedFacilities = useMemo(() => {
    const q = query.trim().toLowerCase();
    return buildings
      .filter((b) => b.id !== origin.id)
      .map((b) => {
        const hasCoords =
          originHasCoords && Number.isFinite(b.latitude) && Number.isFinite(b.longitude);
        const distanceMeters = hasCoords
          ? haversineMeters([origin.latitude, origin.longitude], [b.latitude, b.longitude])
          : null;
        return { building: b, distanceMeters };
      })
      .filter(({ building: b }) => {
        if (category !== 'all' && b.category !== category) return false;
        if (!q) return true;
        return (
          b.name.toLowerCase().includes(q) ||
          b.shortCode.toLowerCase().includes(q) ||
          CATEGORIES[b.category].label.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.facilities.some((f) => f.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.distanceMeters === null && b.distanceMeters === null) {
          return a.building.name.localeCompare(b.building.name);
        }
        if (a.distanceMeters === null) return 1;
        if (b.distanceMeters === null) return -1;
        return a.distanceMeters - b.distanceMeters;
      });
  }, [buildings, origin.id, origin.latitude, origin.longitude, originHasCoords, query, category]);

  const isFiltered = query.trim().length > 0 || category !== 'all';
  const displayed = showAll || isFiltered ? rankedFacilities : rankedFacilities.slice(0, 4);

  return (
    <section aria-labelledby="nearby-facilities-heading" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3
            id="nearby-facilities-heading"
            className="text-[11px] font-bold uppercase tracking-wider text-slate-600"
          >
            Nearby Facilities ({rankedFacilities.length})
          </h3>
          <p className="text-[10px] text-slate-500">
            Straight-line distance from {origin.shortCode} · from existing campus coordinates
          </p>
        </div>
        {!isFiltered && rankedFacilities.length > 4 && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="shrink-0 rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[10.5px] font-bold text-slate-700 transition-colors"
            aria-expanded={showAll}
          >
            {showAll ? 'Show Less' : `Show All (${rankedFacilities.length})`}
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          aria-hidden="true"
          className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter nearby library, labs, canteen..."
          aria-label={`Search facilities near ${origin.name}`}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-brand-cyan focus:outline-none"
        />
      </div>

      {/* Category Filter Chips */}
      <div
        role="group"
        aria-label="Filter nearby facilities by category"
        className="flex items-center gap-1 overflow-x-auto pb-1"
      >
        <button
          type="button"
          onClick={() => setCategory('all')}
          aria-pressed={category === 'all'}
          className={`shrink-0 rounded-lg px-2.5 py-1 text-[10.5px] font-bold transition-colors ${
            category === 'all'
              ? 'bg-navy-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All
        </button>
        {CATEGORY_LIST.map((catId) => {
          const cat = CATEGORIES[catId];
          const active = category === catId;
          return (
            <button
              key={catId}
              type="button"
              onClick={() => setCategory(active ? 'all' : catId)}
              aria-pressed={active}
              className={`shrink-0 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                active
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-brand-cyan'
              }`}
            >
              {cat.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Facility Cards */}
      {displayed.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-600">
          No campus facilities match your filter.
        </div>
      ) : (
        <ul className="space-y-2" aria-label={`Facilities near ${origin.name}`}>
          {displayed.map(({ building: nb, distanceMeters }) => {
            const nbMeta = CATEGORIES[nb.category];
            const NbIcon = getCategoryIcon(nb.category);
            const routable = Boolean(nb.entryNodeId);
            return (
              <li
                key={nb.id}
                className="rounded-xl border border-slate-200/90 bg-white p-2.5 space-y-2 hover:border-brand-cyan/70 transition-colors"
              >
                <div className="flex items-start gap-2.5">
                  <div
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white mt-0.5"
                    style={{ backgroundColor: nbMeta.color }}
                  >
                    <NbIcon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <p className="text-xs font-bold text-slate-900 leading-tight">{nb.name}</p>
                      {distanceMeters !== null && (
                        <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 rounded px-1.5 py-0.5 shrink-0">
                          ~{formatDistance(distanceMeters)}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-semibold ${nbMeta.softBg} ${nbMeta.textColor} ${nbMeta.borderColor}`}
                      >
                        {nbMeta.shortLabel}
                      </span>
                      {routable ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-bold text-emerald-800">
                          <Route aria-hidden="true" className="h-2.5 w-2.5" />
                          Routable
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-300 px-1.5 py-0.5 font-bold text-amber-900">
                          <Clock aria-hidden="true" className="h-2.5 w-2.5" />
                          Path Pending
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[10.5px] text-slate-600 leading-snug line-clamp-2">
                      {nb.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onSelectBuilding(nb)}
                    className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-800 transition-colors"
                    aria-label={`View ${nb.name} on campus map`}
                  >
                    <MapPin aria-hidden="true" className="h-3 w-3 text-brand-blue" />
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => onRouteToBuilding(nb.id)}
                    className={`flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                      routable
                        ? 'bg-navy-900 hover:bg-brand-blue text-white'
                        : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300'
                    }`}
                    aria-label={
                      routable
                        ? `Plan walking route to ${nb.name}`
                        : `View Path Pending notice for ${nb.name}`
                    }
                  >
                    {routable ? (
                      <>
                        <Navigation aria-hidden="true" className="h-3 w-3" />
                        Route
                      </>
                    ) : (
                      <>
                        <Clock aria-hidden="true" className="h-3 w-3" />
                        Path Pending
                      </>
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
