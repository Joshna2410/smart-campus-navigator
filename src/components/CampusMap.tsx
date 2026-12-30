import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, GitBranch, Layers, MapPin, Pause, Play, Repeat, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';
import { useCampusData } from '../context/CampusDataContext';
import {
  CAMPUS_LANDSCAPE,
  CAMPUS_META,
  CATEGORIES,
  ROUTE_EDGES,
  ROUTE_NODES,
} from '../data/campusData';
import { VERIFIED_LOCATION_BY_MAP_ID } from '../data/campusLocationsData';
import { VERIFICATION_BADGE_META } from '../data/campusSurveySchema';
import { VoiceNavigationState } from '../hooks/useVoiceNavigation';
import {
  DiscoveredStreetViewPanorama,
  loadCachedDiscoveryReport,
  subscribeStreetViewUpdates,
} from '../lib/googleStreetView';
import { getCategorySvgPath } from '../lib/icons';
import { formatDistance } from '../lib/pathfinding';
import { CampusBuilding, LocationCategory, MapStyleMode, RouteResult } from '../types/campus';

interface CampusMapProps {
  selectedBuildingId: string | null;
  activeCategory: LocationCategory | 'all';
  route: RouteResult | null;
  sourceId: string;
  destId: string;
  routeFitKey?: number;
  resetMapKey?: number;
  onResetRoute?: () => void;
  onSelectBuilding: (building: CampusBuilding) => void;
  voiceNav?: VoiceNavigationState;
  /** Optional real GPS position + accuracy circle rendered during active outdoor navigation */
  liveUserPosition?: {
    latitude: number;
    longitude: number;
    accuracyMeters?: number;
    stale?: boolean;
  } | null;
}

export const CampusMap: React.FC<CampusMapProps> = ({
  selectedBuildingId,
  activeCategory,
  route,
  sourceId,
  destId,
  routeFitKey = 0,
  resetMapKey = 0,
  onResetRoute,
  onSelectBuilding,
  voiceNav,
  liveUserPosition = null,
}) => {
  const { buildings } = useCampusData();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const landscapeLayerRef = useRef<L.LayerGroup | null>(null);
  const pathsLayerRef = useRef<L.LayerGroup | null>(null);
  const footprintsLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const guideMarkerLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const streetViewPinsLayerRef = useRef<L.LayerGroup | null>(null);
  const liveUserLayerRef = useRef<L.LayerGroup | null>(null);

  const [mapStyle, setMapStyle] = useState<MapStyleMode>('osm');
  const [showNetwork, setShowNetwork] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [showStreetViewPins, setShowStreetViewPins] = useState(false);
  const [streetViewPanos, setStreetViewPanos] = useState<DiscoveredStreetViewPanorama[]>(
    () => loadCachedDiscoveryReport()?.panoramas ?? []
  );

  useEffect(() => {
    return subscribeStreetViewUpdates((rep) => setStreetViewPanos(rep.panoramas));
  }, []);

  // Initialize Leaflet + OpenStreetMap map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: CAMPUS_META.center,
      zoom: 17,
      minZoom: 15,
      maxZoom: 20,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 20,
      attribution: '&copy; OpenStreetMap contributors | VIIT Duvvada: 17.7109°N, 83.1651°E',
    }).addTo(map);

    landscapeLayerRef.current = L.layerGroup().addTo(map);
    pathsLayerRef.current = L.layerGroup().addTo(map);
    footprintsLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    streetViewPinsLayerRef.current = L.layerGroup().addTo(map);
    liveUserLayerRef.current = L.layerGroup().addTo(map);
    guideMarkerLayerRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;

    const t1 = window.setTimeout(() => map.invalidateSize(), 100);
    const t2 = window.setTimeout(() => map.invalidateSize(), 420);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Landscape Digital Twin polygons
  useEffect(() => {
    const layer = landscapeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const isDark = mapStyle === 'dark';

    // Verified VIIT Duvvada campus-level reference anchor (always shown on map)
    L.circle(CAMPUS_META.center, {
      radius: 230,
      color: '#1d4ed8',
      weight: 1.5,
      dashArray: '6 6',
      fillColor: '#3b82f6',
      fillOpacity: 0.04,
      interactive: false,
    }).addTo(layer);

    L.circleMarker(CAMPUS_META.center, {
      radius: 5,
      color: '#ffffff',
      weight: 2,
      fillColor: '#1d4ed8',
      fillOpacity: 1,
    })
      .bindTooltip(
        `<div style="font-size:11px;padding:2px 4px;">
          <strong>VIIT Duvvada Campus Center</strong><br/>
          17.7109° N, 83.1651° E (17°42'39"N, 83°09'54"E)<br/>
          <span style="color:#94a3b8;font-size:10px;">Cross-checked with official map, geotagged PDF, OSM &amp; satellite</span>
        </div>`,
        { direction: 'top' }
      )
      .addTo(layer);

    // Keep real OpenStreetMap campus tiles unobstructed in OSM mode
    if (mapStyle === 'osm') return;

    L.polygon(CAMPUS_LANDSCAPE.boundary, {
      color: isDark ? '#38bdf8' : '#94a3b8',
      weight: 1.5,
      dashArray: '8 6',
      fillColor: isDark ? '#0f2140' : '#f1f5f9',
      fillOpacity: isDark ? 0.55 : 0.45,
      interactive: false,
    }).addTo(layer);

    const lawnOpts: L.PolylineOptions = {
      color: isDark ? '#065f46' : '#86efac',
      weight: 1,
      fillColor: isDark ? '#064e3b' : '#dcfce7',
      fillOpacity: 0.42,
      interactive: false,
    };

    L.polygon(CAMPUS_LANDSCAPE.centralQuad, { ...lawnOpts, fillColor: isDark ? '#065f46' : '#bbf7d0' }).addTo(layer);
    L.polygon(CAMPUS_LANDSCAPE.northGarden, lawnOpts).addTo(layer);
    L.polygon(CAMPUS_LANDSCAPE.westLawn, lawnOpts).addTo(layer);

    const parkOpts: L.PolylineOptions = {
      color: isDark ? '#475569' : '#cbd5e1',
      weight: 1,
      dashArray: '4 4',
      fillColor: isDark ? '#1e293b' : '#e2e8f0',
      fillOpacity: 0.4,
      interactive: false,
    };
    L.polygon(CAMPUS_LANDSCAPE.parkingWest, parkOpts).addTo(layer);
    L.polygon(CAMPUS_LANDSCAPE.parkingEast, parkOpts).addTo(layer);

    // Illustrative center marker (Twin/Dark overlay only)
    L.circle(CAMPUS_LANDSCAPE.reflectingPond, {
      radius: 14,
      color: isDark ? '#38bdf8' : '#0284c7',
      weight: 1.5,
      fillColor: isDark ? '#0284c7' : '#bae6fd',
      fillOpacity: 0.35,
      interactive: false,
    }).addTo(layer);
  }, [mapStyle]);

  // Connected walkable campus paths
  useEffect(() => {
    const layer = pathsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const nodeMap = new Map(ROUTE_NODES.map((n) => [n.id, n]));
    const isDark = mapStyle === 'dark';

    for (const edge of ROUTE_EDGES) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;

      const line = L.polyline(
        [
          [a.latitude, a.longitude],
          [b.latitude, b.longitude],
        ],
        showNetwork
          ? {
              color: edge.covered ? '#06b6d4' : '#334155',
              weight: edge.covered ? 3.5 : 2.5,
              opacity: 0.9,
            }
          : {
              color: isDark ? 'rgba(148,163,184,0.45)' : '#ffffff',
              weight: 5,
              opacity: mapStyle === 'osm' ? 0.6 : 0.94,
              interactive: false,
            }
      );

      if (showNetwork) {
        line.bindTooltip(`${edge.pathName} (${edge.distanceMeters}m${edge.covered ? ' · Covered' : ''})`, {
          sticky: true,
        });
      }
      line.addTo(layer);
    }

    if (showNetwork) {
      for (const n of ROUTE_NODES) {
        L.circleMarker([n.latitude, n.longitude], {
          radius: n.type === 'entrance' ? 4.5 : 3,
          color: '#fff',
          weight: 1.5,
          fillColor: n.type === 'entrance' ? '#0891b2' : '#0f2140',
          fillOpacity: 1,
        })
          .bindTooltip(n.label)
          .addTo(layer);
      }
    }
  }, [mapStyle, showNetwork]);

  // Building footprint polygons
  useEffect(() => {
    const layer = footprintsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const b of buildings) {
      const meta = CATEGORIES[b.category];
      const match = activeCategory === 'all' || b.category === activeCategory;
      const isSelected = b.id === selectedBuildingId || b.id === destId || b.id === sourceId;

      const poly = L.polygon(b.footprint, {
        color: isSelected ? '#06b6d4' : meta.color,
        weight: isSelected ? 3 : 1.5,
        fillColor: meta.color,
        fillOpacity: !match && !isSelected ? 0.14 : isSelected ? 0.45 : 0.28,
      });

      poly.on('click', () => onSelectBuilding(b));
      poly.addTo(layer);
    }
  }, [buildings, activeCategory, selectedBuildingId, sourceId, destId, onSelectBuilding]);

  // Distinct Category Markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const b of buildings) {
      const meta = CATEGORIES[b.category];
      const match = activeCategory === 'all' || b.category === activeCategory;
      const isSelected = b.id === selectedBuildingId;
      const isStart = b.id === sourceId;
      const isDest = b.id === destId;

      const bg = isDest ? '#0891b2' : isStart ? '#059669' : meta.color;
      const size = isSelected || isStart || isDest ? 40 : 34;
      const opacity = !match && !isSelected && !isStart && !isDest ? 0.34 : 1;

      const pulse =
        isSelected || isDest
          ? `<span class="marker-pulse-ring" style="position:absolute;inset:-5px;border-radius:9999px;background:${bg};opacity:.45;"></span>`
          : '';

      const pinBadge = isStart
        ? `<span style="position:absolute;top:-7px;right:-7px;background:#059669;color:#fff;font-size:9px;font-weight:800;padding:1px 5px;border-radius:999px;border:1.5px solid #fff;">A</span>`
        : isDest
        ? `<span style="position:absolute;top:-7px;right:-7px;background:#0e7490;color:#fff;font-size:9px;font-weight:800;padding:1px 5px;border-radius:999px;border:1.5px solid #fff;">B</span>`
        : '';

      const icon = L.divIcon({
        className: 'campus-div-marker',
        html: `
          <div style="opacity:${opacity};display:flex;flex-direction:column;align-items:center;transform:${
            isSelected || isDest ? 'scale(1.1)' : 'scale(1)'
          };transition:transform .2s ease;">
            <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
              ${pulse}
              <div style="position:relative;width:${size}px;height:${size}px;border-radius:12px;background:${bg};border:2.5px solid #fff;box-shadow:0 8px 20px rgba(6,13,31,.28);display:flex;align-items:center;justify-content:center;color:#fff;">
                <svg xmlns="http://www.w3.org/2000/svg" width="${isSelected ? 19 : 16}" height="${
          isSelected ? 19 : 16
        }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${getCategorySvgPath(
          b.category
        )}</svg>
              </div>
              ${pinBadge}
            </div>
            <span style="margin-top:3px;background:rgba(10,22,40,.9);color:#fff;font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:6px;white-space:nowrap;border:1px solid rgba(255,255,255,.22);box-shadow:0 2px 8px rgba(0,0,0,.22);">
              ${b.shortCode}
            </span>
          </div>
        `,
        iconSize: [size + 16, size + 24],
        // Display-only horizontal offset for G Foyer so it remains clickable beside Seminar Halls (SEM)
        // without inventing separate GPS coordinates in campusData.ts.
        iconAnchor: [
          b.id === 'g-foyer' ? (size + 16) / 2 - 48 : (size + 16) / 2,
          size / 2,
        ],
      });

      const routeStatusLabel = b.entryNodeId ? 'Routable' : 'Path Pending';
      const marker = L.marker([b.latitude, b.longitude], {
        icon,
        keyboard: true,
        title: `${b.name} (${meta.label}) — ${routeStatusLabel}`,
        alt: `${b.name}, ${meta.label}, ${routeStatusLabel}. Click or press Enter for details.`,
        zIndexOffset: isSelected || isDest ? 600 : isStart ? 500 : 100,
      });

      const vRec = VERIFIED_LOCATION_BY_MAP_ID[b.id];
      const vStatus = vRec?.verificationStatus ?? 'approximate';
      const vMeta = VERIFICATION_BADGE_META[vStatus];
      const statusNote = !b.entryNodeId
        ? b.id === 'g-foyer'
          ? 'Beside Seminar Halls · walking path pending'
          : 'Approximate position · walking path pending'
        : vStatus === 'official-documented'
          ? 'Official PDF geotagged reference'
          : vStatus === 'map-reference'
          ? 'Cross-checked OSM & satellite position'
          : 'Approximate position · verify on site';

      marker.bindTooltip(
        `<div style="padding:2px 4px;font-size:11px;">
          <strong style="color:#fff;">${b.name}</strong>
          <div style="color:#94a3b8;font-size:10px;">${meta.label} · ${
            b.floors > 0 ? `${b.floors} floors` : b.capacity
          }${isStart ? ' · START (A)' : isDest ? ' · DEST (B)' : ''}</div>
          <div style="color:${vStatus === 'approximate' ? '#fcd34d' : vStatus === 'official-documented' ? '#6ee7b7' : '#93c5fd'};font-size:9px;margin-top:1px;">${vMeta.shortLabel}: ${statusNote}</div>
        </div>`,
        { direction: 'top', offset: [0, -16], className: 'campus-building-label' }
      );

      marker.on('click', () => onSelectBuilding(b));
      marker.addTo(layer);
    }
  }, [buildings, activeCategory, selectedBuildingId, sourceId, destId, onSelectBuilding]);

  // Real discovered Google Street View panorama markers (only rendered when returned by official API)
  useEffect(() => {
    const layer = streetViewPinsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showStreetViewPins || streetViewPanos.length === 0) return;

    for (const p of streetViewPanos) {
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: 6,
        color: '#ffffff',
        weight: 2,
        fillColor: '#4f46e5',
        fillOpacity: 0.95,
      });
      marker.bindTooltip(
        `<div style="font-size:11px;"><strong>360° Street View</strong><br/>Near ${p.associatedBuildingName} (${p.distanceToBuildingMeters}m)</div>`,
        { direction: 'top' }
      );
      marker.on('click', () => {
        navigate(`/explore?mode=streetview&pano=${encodeURIComponent(p.panoId)}`);
      });
      marker.addTo(layer);
    }
  }, [showStreetViewPins, streetViewPanos, navigate]);

  // Draw active walkable shortest path
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (!route?.found || route.coordinates.length < 2) return;

    L.polyline(route.coordinates, {
      color: '#06b6d4',
      weight: 12,
      opacity: 0.28,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layer);

    L.polyline(route.coordinates, {
      color: '#0f2140',
      weight: 6,
      opacity: 0.92,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layer);

    L.polyline(route.coordinates, {
      color: '#22d3ee',
      weight: 3.5,
      dashArray: '10 8',
      lineCap: 'round',
      className: 'animated-route-line',
    }).addTo(layer);

    route.nodes.forEach((n, idx) => {
      if (idx === 0 || idx === route.nodes.length - 1) return;
      L.circleMarker([n.latitude, n.longitude], {
        radius: 4.5,
        color: '#0f2140',
        weight: 2,
        fillColor: '#ffffff',
        fillOpacity: 1,
      })
        .bindTooltip(n.label, { direction: 'top' })
        .addTo(layer);
    });

    map.fitBounds(L.latLngBounds(route.coordinates), { padding: [70, 70], maxZoom: 18, animate: true });
  }, [route, routeFitKey]);

  // Smooth recenter when user resets route
  useEffect(() => {
    if (resetMapKey === 0) return;
    mapRef.current?.flyTo(CAMPUS_META.center, 17, { duration: 0.5 });
  }, [resetMapKey]);

  // Live user GPS position marker + real accuracy circle (only during active navigation)
  useEffect(() => {
    const layer = liveUserLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!liveUserPosition) return;

    const { latitude, longitude, accuracyMeters, stale } = liveUserPosition;
    const fillColor = stale ? '#d97706' : '#2563eb';

    if (typeof accuracyMeters === 'number' && accuracyMeters > 0) {
      L.circle([latitude, longitude], {
        radius: accuracyMeters,
        color: fillColor,
        weight: 1.5,
        opacity: stale ? 0.5 : 0.7,
        fillColor,
        fillOpacity: stale ? 0.08 : 0.14,
        interactive: false,
      }).addTo(layer);
    }

    L.circleMarker([latitude, longitude], {
      radius: 8,
      color: '#ffffff',
      weight: 3,
      fillColor,
      fillOpacity: 1,
    })
      .bindTooltip(
        `<div style="font-size:11px;"><strong>${stale ? 'Last known location (stale)' : 'Your GPS location'}</strong>${
          typeof accuracyMeters === 'number' ? `<br/>Accuracy: ±${Math.round(accuracyMeters)}m` : ''
        }</div>`,
        { direction: 'top' }
      )
      .addTo(layer);
  }, [liveUserPosition]);

  // Moving guided step beacon along the route path during Voice Navigation
  useEffect(() => {
    const layer = guideMarkerLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (!route?.found || !voiceNav || !voiceNav.isActive) return;

    // Map step index (0..steps.length-1) smoothly to route.coordinates
    const coordIdx = Math.min(
      Math.max(0, voiceNav.currentStepIndex),
      Math.max(0, route.coordinates.length - 1)
    );
    const coord = route.coordinates[coordIdx];
    if (!coord) return;

    const beacon = L.divIcon({
      className: 'voice-guide-beacon',
      html: `<div style="position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center;">
        <span class="marker-pulse-ring" style="position:absolute;inset:-4px;border-radius:9999px;background:#06b6d4;opacity:.65;"></span>
        <span style="position:relative;width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 4px 16px rgba(6,13,31,.45);"></span>
      </div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
    L.marker(coord, { icon: beacon, zIndexOffset: 900 }).addTo(layer);
    map.panTo(coord, { animate: true, duration: 0.6 });
  }, [route, voiceNav?.isActive, voiceNav?.currentStepIndex]);

  // Smooth pan when a single building is clicked (without overriding active route)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedBuildingId) return;
    if (route?.found && (selectedBuildingId === destId || selectedBuildingId === sourceId)) return;
    const target = buildings.find((b) => b.id === selectedBuildingId);
    if (target) {
      map.flyTo([target.latitude, target.longitude], Math.max(map.getZoom(), 17.5), { duration: 0.55 });
    }
  }, [buildings, selectedBuildingId, route, sourceId, destId]);

  const mapClass = mapStyle === 'dark' ? 'campus-dark-map' : mapStyle === 'twin' ? 'campus-twin-map' : '';

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={containerRef} className={`h-full w-full z-0 ${mapClass}`} />

      {/* Demo Coordinates Pill */}
      <div className="pointer-events-none absolute top-3 left-14 z-[450]">
        <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-navy-950/90 text-white border border-cyan-400/25 px-3 py-1.5 text-[10px] sm:text-[11px] font-semibold shadow-glass backdrop-blur-md">
          <MapPin className="h-3 w-3 text-cyan-400" />
          <span>{CAMPUS_META.demoCoordsLabel}</span>
        </div>
      </div>

      {/* Floating Right Controls */}
      <div className="absolute top-3 right-3 z-[450] flex flex-col items-end gap-2">
        {/* Map Style Switcher */}
        <div className="glass-panel flex items-center gap-1 rounded-2xl p-1 shadow-glass">
          {([
            { id: 'twin', label: 'Twin' },
            { id: 'osm', label: 'OSM' },
            { id: 'dark', label: 'Dark' },
          ] as Array<{ id: MapStyleMode; label: string }>).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setMapStyle(s.id)}
              className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all ${
                mapStyle === s.id ? 'bg-navy-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {streetViewPanos.length > 0 && (
          <button
            type="button"
            onClick={() => setShowStreetViewPins((v) => !v)}
            aria-pressed={showStreetViewPins}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-glass transition-all ${
              showStreetViewPins ? 'bg-indigo-600 border-indigo-400 text-white' : 'glass-panel text-slate-700 hover:bg-white'
            }`}
            title={`Toggle ${streetViewPanos.length} discovered Street View panorama markers`}
            aria-label="Toggle Street View panorama markers"
          >
            <span className="text-[9.5px] font-extrabold">360°</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowNetwork((v) => !v)}
          aria-pressed={showNetwork}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-glass transition-all ${
            showNetwork ? 'bg-cyan-600 border-cyan-400 text-white' : 'glass-panel text-slate-700 hover:bg-white'
          }`}
          title="Toggle connected walkway graph"
          aria-label="Toggle walkway network overlay"
        >
          <GitBranch aria-hidden="true" className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => mapRef.current?.flyTo(CAMPUS_META.center, 17, { duration: 0.55 })}
          className="glass-panel flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 shadow-glass hover:bg-white transition-all"
          title="Recenter campus map"
          aria-label="Recenter campus map"
        >
          <Crosshair aria-hidden="true" className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setShowLegend((v) => !v)}
          aria-pressed={showLegend}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-glass transition-all ${
            showLegend ? 'bg-navy-900 border-navy-700 text-white' : 'glass-panel text-slate-700 hover:bg-white'
          }`}
          title="Show marker legend"
          aria-label="Toggle marker legend"
        >
          <Layers aria-hidden="true" className="h-4 w-4" />
        </button>

        {showLegend && (
          <div className="glass-panel w-56 rounded-2xl p-3 shadow-glass-lg space-y-1.5 text-[11px] animate-fade-in">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Campus Markers</p>
            {Object.values(CATEGORIES).map((c) => (
              <div key={c.id} className="flex items-center gap-2 text-slate-700 font-medium">
                <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: c.color }} />
                <span>{c.label}</span>
              </div>
            ))}
            <div className="pt-1.5 mt-1.5 border-t border-slate-200 space-y-1 text-[10px] text-slate-600">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span>Source (A)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-600" />
                <span>Destination (B)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-0.5 w-4 rounded bg-cyan-500" />
                <span>A* Walkway Path</span>
              </div>
            </div>
            <p className="pt-1 text-[9.5px] leading-snug text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-2 py-1">
              Real OSM base map centered at 17.7109°N, 83.1651°E (Duvvada). Aligned to official map, geotagged PDF &amp; OSM; Cafeteria &amp; Mech/Civil Labs are approximate.
            </p>
          </div>
        )}
      </div>

      {/* Floating Route Summary / Live Voice Instruction Card on Map (clears Ask VIIT button on mobile) */}
      {route?.found && voiceNav?.isActive ? (
        <div className="absolute bottom-24 sm:bottom-4 left-3 right-3 sm:right-auto sm:max-w-md z-[450] glass-dark text-white rounded-2xl p-3.5 shadow-glass-lg space-y-2.5 animate-slide-up">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                  voiceNav.status === 'playing' ? 'bg-cyan-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 truncate">
                {voiceNav.status === 'paused' ? 'Guide Paused' : voiceNav.muted || !voiceNav.speechSupported ? 'Written Guide' : 'Voice Navigation'} · {voiceNav.currentStepIndex + 1}/{voiceNav.totalSteps}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={voiceNav.repeat}
                aria-label="Repeat instruction"
                title="Repeat instruction"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-cyan-200 transition-colors"
              >
                <Repeat className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={voiceNav.toggleMute}
                aria-label={voiceNav.muted ? 'Unmute' : 'Mute'}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-cyan-200 transition-colors"
              >
                {voiceNav.muted ? <VolumeX className="h-3.5 w-3.5 text-amber-300" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={voiceNav.status === 'playing' ? voiceNav.pause : voiceNav.resume}
                aria-label={voiceNav.status === 'playing' ? 'Pause guidance' : 'Resume guidance'}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 transition-colors"
              >
                {voiceNav.status === 'playing' ? (
                  <Pause className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={voiceNav.stop}
                aria-label="Stop guidance"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white transition-colors"
              >
                <Square className="h-3 w-3 fill-current" />
              </button>
            </div>
          </div>
          <p className="text-xs sm:text-[13px] font-semibold leading-snug text-white">
            {voiceNav.currentText}
          </p>
          <p className="text-[10px] text-slate-400">
            Simulated step-by-step preview · Not real-time GPS tracking
          </p>
        </div>
      ) : route?.found ? (
        <div
          role="status"
          aria-live="polite"
          className="absolute bottom-24 sm:bottom-4 left-3 right-3 sm:right-auto sm:max-w-md z-[450] glass-dark text-white rounded-2xl px-4 py-3 shadow-glass-lg flex items-center justify-between gap-3 animate-slide-up"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-bold uppercase tracking-wider">
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                A: {route.start.shortCode}
              </span>
              <span className="text-slate-400">→</span>
              <span className="inline-flex items-center gap-1 text-cyan-300">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                B: {route.end.shortCode}
              </span>
              <span className="text-amber-300/90 normal-case font-semibold">· Campus walkways</span>
            </div>
            <p className="font-display text-sm sm:text-base font-bold leading-tight mt-0.5 truncate">
              {route.estimatedMinutes} min walk · {formatDistance(route.totalDistanceMeters)}
            </p>
            <p className="text-[10px] text-slate-300 truncate mt-0.5">
              {route.start.name} → {route.end.name}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {['adm', 'lib', 'hum'].includes(route.end.id) && (
              <Link
                to={
                  route.end.id === 'lib'
                    ? `/navigate?from=${encodeURIComponent(route.start.id)}&room=f2-g02`
                    : `/navigate?from=${encodeURIComponent(route.start.id)}&room=f1-c12`
                }
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-2.5 py-2 text-xs font-bold text-white shrink-0 transition-colors"
                title="Open Unified Outdoor → Indoor Navigation (F1–F4)"
              >
                <Layers aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Indoor</span>
              </Link>
            )}
            {onResetRoute && (
              <button
                type="button"
                onClick={onResetRoute}
                aria-label="Reset route"
                title="Reset route"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
            {voiceNav && (
              <button
                type="button"
                onClick={voiceNav.start}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan px-3 py-2 text-xs font-bold text-white shadow-glow hover:brightness-105 shrink-0 transition-all"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Start Voice</span>
                <span className="sm:hidden">Voice</span>
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
