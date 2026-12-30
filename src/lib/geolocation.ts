import {
  CAMPUS_LANDSCAPE,
  CAMPUS_META,
  ROUTE_NODES,
  haversineMeters,
} from '../data/campusData';
import { getVisitorLabel } from '../data/visitorLabels';
import { CampusBuilding, RouteNode } from '../types/campus';

/** High-confidence threshold: auto-accept verified routable match inside campus */
export const HIGH_ACCURACY_THRESHOLD_METERS = 100;
/** Moderate threshold: suggest nearest verified landmark and ask visitor to confirm */
export const MODERATE_ACCURACY_THRESHOLD_METERS = 150;
/** Maximum allowed distance to a matched routable entrance (never match a distant point) */
export const MAX_MATCH_DISTANCE_METERS = 180;
/** Grace buffer outside the compound wall so visitors standing right at Main Gate still match cleanly */
const GATE_VICINITY_BUFFER_METERS = 45;

export type CampusGpsStatus =
  | 'inside-campus'
  | 'moderate-accuracy'
  | 'outside-campus'
  | 'poor-accuracy'
  | 'permission-denied'
  | 'unavailable'
  | 'timeout'
  | 'unsupported'
  | 'error';

export interface CampusGpsResult {
  ok: boolean;
  status: CampusGpsStatus;
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
  insideCampus?: boolean;
  poorAccuracy?: boolean;
  requiresConfirmation?: boolean;
  distanceFromCampusMeters?: number;
  nearestBuilding?: CampusBuilding;
  matchedNodeId?: string;
  matchedNodeLabel?: string;
  distanceToNearestMeters?: number;
  timestamp?: number;
  headline: string;
  reason: string;
}

export const STALE_FIX_AFTER_MS = 20_000;
export const OFF_ROUTE_THRESHOLD_METERS = 35;
export const MAX_PLAUSIBLE_SPEED_MPS = 25; // ~90 km/h — rejects wild GPS teleports on foot

export interface TrackedGpsPoint {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  timestamp: number;
}

/**
 * Lightly smooths small GPS jitter (< 15m) while passing real walking movement (>= 15m)
 * through immediately so the marker never lags behind the visitor.
 */
export function smoothGpsPosition(
  prev: TrackedGpsPoint | null,
  next: TrackedGpsPoint
): TrackedGpsPoint {
  if (!prev) return next;
  const dist = haversineMeters([prev.latitude, prev.longitude], [next.latitude, next.longitude]);
  if (dist >= 15) return next;
  const alpha = 0.65;
  return {
    latitude: prev.latitude + (next.latitude - prev.latitude) * alpha,
    longitude: prev.longitude + (next.longitude - prev.longitude) * alpha,
    accuracyMeters: Math.round(next.accuracyMeters),
    timestamp: next.timestamp,
  };
}

/** Detects physically implausible GPS position jumps (e.g. cached cell-tower bounce) */
export function isImplausibleJump(
  prev: TrackedGpsPoint | null,
  next: TrackedGpsPoint
): boolean {
  if (!prev) return false;
  const dtSec = (next.timestamp - prev.timestamp) / 1000;
  if (dtSec <= 0) return false;
  const dist = haversineMeters([prev.latitude, prev.longitude], [next.latitude, next.longitude]);
  if (dtSec < 3 && dist > 120) return true;
  if (dtSec <= 30 && dist / dtSec > MAX_PLAUSIBLE_SPEED_MPS) return true;
  return false;
}

function pointToSegmentMeters(
  p: [number, number],
  a: [number, number],
  b: [number, number]
): number {
  const refLatRad = (p[0] * Math.PI) / 180;
  const mPerDegLat = 111_320;
  const mPerDegLng = 111_320 * Math.cos(refLatRad);

  const ax = (a[1] - p[1]) * mPerDegLng;
  const ay = (a[0] - p[0]) * mPerDegLat;
  const bx = (b[1] - p[1]) * mPerDegLng;
  const by = (b[0] - p[0]) * mPerDegLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(ax, ay);
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/** Minimum distance in metres from a GPS point to a campus route polyline */
export function distanceToPolylineMeters(
  point: [number, number],
  polyline: Array<[number, number]>
): number {
  if (polyline.length === 0) return Infinity;
  if (polyline.length === 1) return haversineMeters(point, polyline[0]);
  let best = Infinity;
  for (let i = 0; i < polyline.length - 1; i++) {
    const d = pointToSegmentMeters(point, polyline[i], polyline[i + 1]);
    if (d < best) best = d;
  }
  return Math.round(best);
}

/** Checks whether the visitor has meaningfully deviated from the active walking route */
export function isOffRoute(
  point: [number, number],
  polyline: Array<[number, number]>,
  thresholdMeters = OFF_ROUTE_THRESHOLD_METERS
): boolean {
  if (polyline.length < 2) return false;
  return distanceToPolylineMeters(point, polyline) > thresholdMeters;
}

/**
 * Ray-casting point-in-polygon check against the verified OSM compound wall
 * (`CAMPUS_LANDSCAPE.boundary`, way 1355591102).
 */
export function isPointInPolygon(
  point: [number, number],
  polygon: Array<[number, number]>
): boolean {
  const [lat, lng] = point;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [latI, lngI] = polygon[i];
    const [latJ, lngJ] = polygon[j];
    const intersects =
      lngI > lng !== lngJ > lng &&
      lat < ((latJ - latI) * (lng - lngI)) / (lngJ - lngI) + latI;
    if (intersects) inside = !inside;
  }
  return inside;
}

function minDistanceToBoundaryMeters(
  point: [number, number],
  polygon: Array<[number, number]>
): number {
  let best = Infinity;
  for (const vertex of polygon) {
    const d = haversineMeters(point, vertex);
    if (d < best) best = d;
  }
  return Math.round(best);
}

/**
 * Pure, unit-testable evaluator that classifies a GPS coordinate against the real
 * OSM VIIT campus boundary and matches it ONLY to verified, routable campus locations
 * (never Temple, G Foyer, or any Path Pending location).
 */
export function evaluateCampusPosition(
  latitude: number,
  longitude: number,
  accuracyMeters: number | null,
  buildings: CampusBuilding[],
  routeNodes: RouteNode[] = ROUTE_NODES,
  boundary: Array<[number, number]> = CAMPUS_LANDSCAPE.boundary
): CampusGpsResult {
  const roundedAcc =
    typeof accuracyMeters === 'number' && Number.isFinite(accuracyMeters) && accuracyMeters >= 0
      ? Math.round(accuracyMeters)
      : undefined;

  const point: [number, number] = [latitude, longitude];
  const strictlyInside = isPointInPolygon(point, boundary);
  const nearestWallMeters = minDistanceToBoundaryMeters(point, boundary);

  // Strict routable filter: must have a valid entryNodeId present in the pedestrian graph
  const validNodeMap = new Map(routeNodes.map((n) => [n.id, n]));
  const routableBuildings = buildings.filter(
    (b) => Boolean(b.entryNodeId) && validNodeMap.has(b.entryNodeId)
  );

  // Check if visitor is standing directly near Main Gate entrance (right outside south wall)
  const mainGate = routableBuildings.find((b) => b.id === 'hst-s');
  const distToMainGate = mainGate
    ? haversineMeters(point, [mainGate.latitude, mainGate.longitude])
    : Infinity;
  const nearGate = distToMainGate <= GATE_VICINITY_BUFFER_METERS;
  const insideCampus = strictlyInside || nearGate;

  // Tier 3 (> 150m): Too imprecise — ask visitor to retry or choose manually
  if (typeof roundedAcc === 'number' && roundedAcc > MODERATE_ACCURACY_THRESHOLD_METERS) {
    return {
      ok: false,
      status: 'poor-accuracy',
      latitude,
      longitude,
      accuracyMeters: roundedAcc,
      insideCampus,
      poorAccuracy: true,
      distanceFromCampusMeters: strictlyInside ? 0 : nearestWallMeters,
      headline: 'GPS accuracy is too low.',
      reason: `Reported accuracy is ${roundedAcc} metres (above ${MODERATE_ACCURACY_THRESHOLD_METERS}m). Step outdoors for a clearer signal and try again, or choose a starting point manually.`,
    };
  }

  // Outside VIIT campus boundary (and beyond gate buffer)
  if (!insideCampus) {
    const distFromCenter = haversineMeters(point, CAMPUS_META.center);
    return {
      ok: false,
      status: 'outside-campus',
      latitude,
      longitude,
      accuracyMeters: roundedAcc,
      insideCampus: false,
      distanceFromCampusMeters: Math.round(Math.min(nearestWallMeters, distFromCenter)),
      headline: 'Outside campus — choose a starting point.',
      reason: `You appear to be ~${Math.round(Math.min(nearestWallMeters, distFromCenter))}m outside the VIIT Duvvada campus boundary. Select Main Entrance or any campus landmark manually.`,
    };
  }

  // Match strictly to the nearest verified, routable campus entrance / landmark
  let bestBuilding: CampusBuilding | undefined;
  let bestNode: RouteNode | undefined;
  let bestDist = Infinity;

  for (const b of routableBuildings) {
    const node = validNodeMap.get(b.entryNodeId)!;
    const dBuilding = haversineMeters(point, [b.latitude, b.longitude]);
    const dNode = haversineMeters(point, [node.latitude, node.longitude]);
    const d = Math.min(dBuilding, dNode);
    if (d < bestDist) {
      bestDist = d;
      bestBuilding = b;
      bestNode = node;
    }
  }

  // Do NOT auto-select or suggest a distant landmark just because it is nearest
  if (!bestBuilding || !bestNode || bestDist > MAX_MATCH_DISTANCE_METERS) {
    return {
      ok: false,
      status: 'error',
      latitude,
      longitude,
      accuracyMeters: roundedAcc,
      insideCampus: true,
      headline: 'No nearby verified starting point.',
      reason: `No verified, routable campus entrance is within ${MAX_MATCH_DISTANCE_METERS}m of this reading. Please choose your starting point manually.`,
    };
  }

  const label = getVisitorLabel(bestBuilding);

  // Tier 2 (101–150m): Moderate accuracy — suggest nearest verified landmark and let visitor confirm
  if (typeof roundedAcc === 'number' && roundedAcc > HIGH_ACCURACY_THRESHOLD_METERS) {
    return {
      ok: false,
      status: 'moderate-accuracy',
      latitude,
      longitude,
      accuracyMeters: roundedAcc,
      insideCampus: true,
      poorAccuracy: false,
      requiresConfirmation: true,
      distanceFromCampusMeters: 0,
      nearestBuilding: bestBuilding,
      matchedNodeId: bestNode.id,
      matchedNodeLabel: bestNode.label,
      distanceToNearestMeters: Math.round(bestDist),
      headline: `You appear to be near the ${label.friendlyName}.`,
      reason: `GPS accuracy is moderate (${roundedAcc} metres — approximate, not exact). Please confirm below or choose another starting point.`,
    };
  }

  // Tier 1 (0–100m): High confidence — auto-accept verified routable match
  return {
    ok: true,
    status: 'inside-campus',
    latitude,
    longitude,
    accuracyMeters: roundedAcc,
    insideCampus: true,
    poorAccuracy: false,
    requiresConfirmation: false,
    distanceFromCampusMeters: 0,
    nearestBuilding: bestBuilding,
    matchedNodeId: bestNode.id,
    matchedNodeLabel: bestNode.label,
    distanceToNearestMeters: Math.round(bestDist),
    headline: `You appear to be near the ${label.friendlyName}.`,
    reason: `Matched as an approximate navigation starting point (~${Math.round(bestDist)}m away) — not necessarily your exact spot.`,
  };
}

/**
 * Single opt-in browser Geolocation lookup (NO continuous tracking, NO permanent storage,
 * NO external uploads). Triggered only when the user clicks "Use My Location".
 */
export function locateNearestCampusBuilding(
  buildings: CampusBuilding[],
  timeoutMs = 12000
): Promise<CampusGpsResult> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({
        ok: false,
        status: 'unsupported',
        headline: 'GPS not supported in this browser.',
        reason: 'Your browser does not support location detection. Please choose a starting point manually.',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const evalRes = evaluateCampusPosition(latitude, longitude, accuracy, buildings, ROUTE_NODES);
        resolve({ ...evalRes, timestamp: pos.timestamp || Date.now() });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({
            ok: false,
            status: 'permission-denied',
            headline: 'Location permission required.',
            reason: 'Location access was denied. Enable permission in your browser settings and try again, or choose a starting point manually.',
          });
          return;
        }
        if (err.code === err.TIMEOUT) {
          resolve({
            ok: false,
            status: 'timeout',
            headline: 'Location request timed out.',
            reason: 'Detecting your GPS signal took too long. Try again outdoors, or choose a starting point manually.',
          });
          return;
        }
        if (err.code === err.POSITION_UNAVAILABLE) {
          resolve({
            ok: false,
            status: 'unavailable',
            headline: 'GPS location unavailable.',
            reason: 'Your device could not determine a GPS fix right now. Please choose a starting point manually.',
          });
          return;
        }
        resolve({
          ok: false,
          status: 'error',
          headline: 'Could not detect location.',
          reason: 'Please try again or choose a starting point manually.',
        });
      },
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 0,
      }
    );
  });
}
