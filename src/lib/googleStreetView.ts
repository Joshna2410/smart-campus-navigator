import { haversineMeters } from '../data/campusData';
import { CampusBuilding, RouteNode } from '../types/campus';

export interface DiscoveredStreetViewPanorama {
  panoId: string;
  lat: number;
  lng: number;
  description: string;
  shortDescription: string;
  imageDate: string | null;
  copyright: string;
  linksCount: number;
  associatedBuildingId: string;
  associatedBuildingName: string;
  distanceToBuildingMeters: number;
  sampledFromLabel: string;
}

export interface AreaCoverageItem {
  buildingId: string;
  buildingName: string;
  shortCode: string;
  nearbyPanoIds: string[];
  nearestDistanceMeters: number | null;
  hasCoverage: boolean;
}

export interface StreetViewDiscoveryReport {
  discoveredAt: string;
  sampledPointsCount: number;
  uniquePanoramasCount: number;
  panoramas: DiscoveredStreetViewPanorama[];
  areaCoverage: AreaCoverageItem[];
  coveredAreaIds: string[];
  uncoveredAreaIds: string[];
  warnings: string[];
}

export interface MinimalLatLng {
  lat: () => number;
  lng: () => number;
}

export interface MinimalStreetViewLocation {
  pano?: string;
  latLng?: MinimalLatLng | null;
  description?: string;
  shortDescription?: string;
}

export interface MinimalStreetViewData {
  location?: MinimalStreetViewLocation;
  links?: Array<{ pano?: string; description?: string; heading?: number }>;
  imageDate?: string;
  copyright?: string;
}

export interface MinimalStreetViewPanorama {
  setPano: (panoId: string) => void;
  setPov: (pov: { heading: number; pitch: number }) => void;
  setZoom: (zoom: number) => void;
  setVisible: (visible: boolean) => void;
  getPano: () => string;
  getLocation: () => MinimalStreetViewLocation | undefined;
  addListener: (eventName: string, handler: () => void) => { remove: () => void };
}

interface MinimalStreetViewService {
  getPanorama: (
    req: {
      location: { lat: number; lng: number };
      radius: number;
      preference?: string;
      source?: string;
    },
    callback: (data: MinimalStreetViewData | null, status: string) => void
  ) => void;
}

interface MinimalGoogleMaps {
  maps: {
    StreetViewService: new () => MinimalStreetViewService;
    StreetViewPanorama: new (
      el: HTMLElement,
      opts: Record<string, unknown>
    ) => MinimalStreetViewPanorama;
    StreetViewStatus?: { OK?: string; ZERO_RESULTS?: string };
    StreetViewPreference?: { NEAREST?: string };
    StreetViewSource?: { DEFAULT?: string; OUTDOOR?: string };
  };
}

declare global {
  interface Window {
    google?: MinimalGoogleMaps;
    gm_authFailure?: () => void;
    __viitGmScriptPromise?: Promise<MinimalGoogleMaps>;
  }
}

const METADATA_CACHE_KEY = 'viit_streetview_meta_v1';
const UPDATE_EVENT = 'viit-streetview-meta-updated';

export type GoogleMapsKeyStatus = 'configured' | 'missing' | 'placeholder';

const PLACEHOLDER_KEY_PATTERN =
  /^(?:your[_-]?|paste[_-]?|replace[_-]?|insert[_-]?|example|demo|xxx+|<.*>)/i;

export function getGoogleMapsApiKey(): string {
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  return typeof key === 'string' ? key.trim().replace(/^["']|["']$/g, '') : '';
}

export function getGoogleMapsKeyStatus(rawKey?: string): GoogleMapsKeyStatus {
  const key = (rawKey ?? getGoogleMapsApiKey()).trim().replace(/^["']|["']$/g, '');
  if (!key) return 'missing';
  if (PLACEHOLDER_KEY_PATTERN.test(key) || key.length < 15) return 'placeholder';
  return 'configured';
}

export function isGoogleMapsKeyConfigured(): boolean {
  return getGoogleMapsKeyStatus() === 'configured';
}

export type StreetViewErrorCode =
  | 'missing-key'
  | 'placeholder-key'
  | 'auth-failure'
  | 'request-denied'
  | 'quota-exceeded'
  | 'network-error'
  | 'unknown';

export interface StreetViewErrorInfo {
  code: StreetViewErrorCode;
  title: string;
  message: string;
  checklist: string[];
}

export function describeStreetViewError(
  code: StreetViewErrorCode,
  detail?: string
): StreetViewErrorInfo {
  switch (code) {
    case 'missing-key':
      return {
        code,
        title: 'Google Maps API Key Not Found',
        message:
          'No VITE_GOOGLE_MAPS_API_KEY environment variable is set in this project.',
        checklist: [
          'Copy .env.example to .env in the project root folder.',
          'Paste your real key after VITE_GOOGLE_MAPS_API_KEY= (no quotes or spaces).',
          'Stop and restart npm.cmd run dev so Vite reloads the .env file.',
        ],
      };
    case 'placeholder-key':
      return {
        code,
        title: 'Placeholder API Key Detected',
        message:
          'VITE_GOOGLE_MAPS_API_KEY appears to still contain a placeholder or incomplete value.',
        checklist: [
          'Open .env in the project root folder.',
          'Replace the placeholder text with your real Google Maps Platform API key.',
          'Restart npm.cmd run dev after saving.',
        ],
      };
    case 'auth-failure':
    case 'request-denied':
      return {
        code,
        title: 'Google Maps Rejected This API Key',
        message:
          detail ||
          'Google Cloud returned an authentication or permission error for this key.',
        checklist: [
          'Confirm the API key is valid (InvalidKeyMapError).',
          'Confirm "Maps JavaScript API" is enabled in Google Cloud Console (ApiNotActivatedMapError).',
          'Confirm billing is linked to your Google Cloud project (BillingNotEnabledMapError).',
          'Confirm HTTP referrer restrictions allow http://localhost:5173/* and your deployed domain (RefererNotAllowedMapError).',
        ],
      };
    case 'quota-exceeded':
      return {
        code,
        title: 'Street View Query Quota Reached',
        message:
          detail ||
          'Google Street View returned OVER_QUERY_LIMIT. Wait briefly or check quotas in Google Cloud Console.',
        checklist: [
          'Check billing and daily quota limits in Google Cloud Console.',
          'Wait a minute before clicking Re-scan Street View.',
        ],
      };
    case 'network-error':
      return {
        code,
        title: 'Could Not Load Google Maps Script',
        message:
          detail ||
          'The browser could not download https://maps.googleapis.com/maps/api/js.',
        checklist: [
          'Check your internet connection.',
          'Check whether an ad blocker, firewall, or VPN is blocking maps.googleapis.com.',
        ],
      };
    default:
      return {
        code: 'unknown',
        title: 'Unable to Load Google Street View',
        message: detail || 'An unexpected error occurred while initializing Street View.',
        checklist: [
          'Check the browser DevTools Console (F12) for the exact Google Maps error code.',
          'Verify VITE_GOOGLE_MAPS_API_KEY in .env and restart the dev server.',
        ],
      };
  }
}

/**
 * Loads the official Google Maps JavaScript API dynamically using VITE_GOOGLE_MAPS_API_KEY.
 * Never hardcodes credentials, never scrapes imagery, and surfaces auth/billing failures cleanly.
 */
export function loadGoogleMapsJsApi(): Promise<MinimalGoogleMaps> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps JavaScript API requires a browser environment.'));
  }
  const keyStatus = getGoogleMapsKeyStatus();
  if (keyStatus === 'missing') {
    return Promise.reject(
      new Error('Missing VITE_GOOGLE_MAPS_API_KEY. Enable Maps JavaScript API and add your key in .env.')
    );
  }
  if (keyStatus === 'placeholder') {
    return Promise.reject(
      new Error('Placeholder VITE_GOOGLE_MAPS_API_KEY detected. Replace it with your real Google Maps API key in .env.')
    );
  }
  const key = getGoogleMapsApiKey();
  if (window.google?.maps?.StreetViewService && window.google?.maps?.StreetViewPanorama) {
    return Promise.resolve(window.google);
  }
  if (window.__viitGmScriptPromise) {
    return window.__viitGmScriptPromise;
  }

  window.__viitGmScriptPromise = new Promise<MinimalGoogleMaps>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-viit-google-maps="1"]');
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.google?.maps) resolve(window.google);
        else reject(new Error('Google Maps script loaded but API object is missing.'));
      });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Maps script.')));
      return;
    }

    const prevAuth = window.gm_authFailure;
    window.gm_authFailure = () => {
      prevAuth?.();
      window.dispatchEvent(new CustomEvent('viit-google-maps-auth-failure'));
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.dataset.viitGoogleMaps = '1';
    script.onload = () => {
      if (window.google?.maps?.StreetViewService && window.google?.maps?.StreetViewPanorama) {
        resolve(window.google);
      } else {
        window.__viitGmScriptPromise = undefined;
        reject(new Error('Google Maps JavaScript API loaded without Street View services.'));
      }
    };
    script.onerror = () => {
      window.__viitGmScriptPromise = undefined;
      reject(
        new Error('Could not load Google Maps JavaScript API. Check network access, API key, and referrer restrictions.')
      );
    };
    document.head.appendChild(script);
  });

  return window.__viitGmScriptPromise;
}

/**
 * Builds sample query points strictly from existing VIIT campus buildings and road nodes.
 * Does NOT invent coordinates or modify the campus pedestrian graph.
 */
export function buildCampusSamplePoints(
  buildings: CampusBuilding[],
  routeNodes: RouteNode[]
): Array<{ label: string; lat: number; lng: number; radius: number }> {
  const seen = new Set<string>();
  const points: Array<{ label: string; lat: number; lng: number; radius: number }> = [];

  const push = (label: string, lat: number, lng: number, radius: number) => {
    const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
    if (seen.has(key)) return;
    seen.add(key);
    points.push({ label, lat, lng, radius });
  };

  for (const b of buildings) {
    // 70m search radius around campus landmarks to pick up adjacent road panoramas & user Photo Spheres
    push(b.name, b.latitude, b.longitude, 70);
  }
  for (const n of routeNodes) {
    push(n.label, n.latitude, n.longitude, 55);
  }

  return points;
}

function findNearestBuilding(
  lat: number,
  lng: number,
  buildings: CampusBuilding[]
): { building: CampusBuilding; distanceMeters: number } {
  let best = buildings[0];
  let bestDist = Infinity;
  for (const b of buildings) {
    const d = haversineMeters([lat, lng], [b.latitude, b.longitude]);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return { building: best, distanceMeters: Math.round(bestDist) };
}

/**
 * Discovers all unique official Google Street View panoramas (including publicly contributed
 * Photo Spheres via StreetViewSource.DEFAULT) around VIIT campus sample points.
 * Stores metadata ONLY (panoId, actual returned latLng, attribution text) — never imagery.
 */
export async function discoverCampusStreetViewPanoramas(
  buildings: CampusBuilding[],
  routeNodes: RouteNode[],
  options?: {
    onProgress?: (completed: number, total: number, foundSoFar: number) => void;
    signal?: AbortSignal;
  }
): Promise<StreetViewDiscoveryReport> {
  const gm = await loadGoogleMapsJsApi();
  const service = new gm.maps.StreetViewService();
  const samplePoints = buildCampusSamplePoints(buildings, routeNodes);
  const okStatus = gm.maps.StreetViewStatus?.OK ?? 'OK';
  const preference = gm.maps.StreetViewPreference?.NEAREST;
  const source = gm.maps.StreetViewSource?.DEFAULT;

  const byPanoId = new Map<string, DiscoveredStreetViewPanorama>();
  const warnings: string[] = [];

  for (let i = 0; i < samplePoints.length; i++) {
    if (options?.signal?.aborted) break;
    const pt = samplePoints[i];

    try {
      const data = await new Promise<MinimalStreetViewData | null>((resolve, reject) => {
        service.getPanorama(
          {
            location: { lat: pt.lat, lng: pt.lng },
            radius: pt.radius,
            ...(preference ? { preference } : {}),
            ...(source ? { source } : {}),
          },
          (result, status) => {
            if (status === okStatus && result?.location?.pano) {
              resolve(result);
            } else if (status === 'ZERO_RESULTS' || status === gm.maps.StreetViewStatus?.ZERO_RESULTS) {
              resolve(null);
            } else if (status === 'REQUEST_DENIED' || status === 'OVER_QUERY_LIMIT') {
              reject(new Error(`Google Street View API returned ${status}.`));
            } else {
              resolve(null);
            }
          }
        );
      });

      if (data?.location?.pano && data.location.latLng) {
        const panoId = data.location.pano;
        if (!byPanoId.has(panoId)) {
          const lat = data.location.latLng.lat();
          const lng = data.location.latLng.lng();
          const nearest = findNearestBuilding(lat, lng, buildings);
          byPanoId.set(panoId, {
            panoId,
            lat,
            lng,
            description: data.location.description || nearest.building.name,
            shortDescription: data.location.shortDescription || pt.label,
            imageDate: data.imageDate ?? null,
            copyright: data.copyright || '© Google',
            linksCount: data.links?.length ?? 0,
            associatedBuildingId: nearest.building.id,
            associatedBuildingName: nearest.building.name,
            distanceToBuildingMeters: nearest.distanceMeters,
            sampledFromLabel: pt.label,
          });
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Street View lookup failed';
      warnings.push(msg);
      if (msg.includes('REQUEST_DENIED') || msg.includes('OVER_QUERY_LIMIT')) {
        break;
      }
    }

    options?.onProgress?.(i + 1, samplePoints.length, byPanoId.size);
  }

  const panoramas = Array.from(byPanoId.values()).sort(
    (a, b) =>
      a.associatedBuildingName.localeCompare(b.associatedBuildingName) ||
      a.distanceToBuildingMeters - b.distanceToBuildingMeters
  );

  // Build honest per-location coverage summary (matches panoramas within 120m of each landmark)
  const areaCoverage: AreaCoverageItem[] = buildings.map((b) => {
    const nearby = panoramas
      .map((p) => ({
        panoId: p.panoId,
        dist: Math.round(haversineMeters([b.latitude, b.longitude], [p.lat, p.lng])),
      }))
      .filter((x) => x.dist <= 120)
      .sort((a, b2) => a.dist - b2.dist);

    return {
      buildingId: b.id,
      buildingName: b.name,
      shortCode: b.shortCode,
      nearbyPanoIds: nearby.map((x) => x.panoId),
      nearestDistanceMeters: nearby[0]?.dist ?? null,
      hasCoverage: nearby.length > 0,
    };
  });

  const report: StreetViewDiscoveryReport = {
    discoveredAt: new Date().toISOString(),
    sampledPointsCount: samplePoints.length,
    uniquePanoramasCount: panoramas.length,
    panoramas,
    areaCoverage,
    coveredAreaIds: areaCoverage.filter((a) => a.hasCoverage).map((a) => a.buildingId),
    uncoveredAreaIds: areaCoverage.filter((a) => !a.hasCoverage).map((a) => a.buildingId),
    warnings: Array.from(new Set(warnings)),
  };

  saveCachedDiscoveryReport(report);
  return report;
}

/** Caches text metadata ONLY (panoId, lat, lng, coverage) in sessionStorage — zero imagery. */
export function saveCachedDiscoveryReport(report: StreetViewDiscoveryReport): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(METADATA_CACHE_KEY, JSON.stringify(report));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: report }));
  } catch {
    // ignore storage limits
  }
}

export function loadCachedDiscoveryReport(): StreetViewDiscoveryReport | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(METADATA_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StreetViewDiscoveryReport;
    if (!Array.isArray(parsed.panoramas)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function subscribeStreetViewUpdates(
  cb: (report: StreetViewDiscoveryReport) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const custom = ev as CustomEvent<StreetViewDiscoveryReport>;
    if (custom.detail) cb(custom.detail);
  };
  window.addEventListener(UPDATE_EVENT, handler);
  return () => window.removeEventListener(UPDATE_EVENT, handler);
}
