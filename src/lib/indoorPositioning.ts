import {
  FloorNumber,
  IndoorHotspot,
  getIndoorHotspotById,
} from '../data/academicBlockFloorPlans';
import { CampusGpsResult, locateNearestCampusBuilding } from './geolocation';
import { CampusBuilding } from '../types/campus';

const ANCHOR_SESSION_KEY = 'viit_indoor_anchor_id_v1';

export type IndoorAnchorPrecision = 'room-anchor' | 'corridor-anchor' | 'outdoor-transition';

export interface IndoorAnchorInfo {
  hotspot: IndoorHotspot;
  floor: FloorNumber;
  precision: IndoorAnchorPrecision;
  method: 'qr-anchor' | 'session-qr' | 'outdoor-transition';
  label: string;
  precisionNote: string;
}

export interface AutoIndoorSourceResult {
  status: 'detected' | 'needs-floor-qr' | 'undetected';
  anchor: IndoorAnchorInfo | null;
  gpsResult: CampusGpsResult | null;
  headline: string;
  message: string;
}

export const UNDETECTED_INDOOR_MESSAGE =
  'Your indoor location could not be identified yet. Scan the nearest indoor location QR code or enable location access.';

/**
 * Verified floor-entrance & vertical-connector QR anchor points inside VIIT Main Block.
 * Scanning any anchor sets the exact indoor starting node without guessing nearby rooms.
 * (Exact room stickers like `f2-a22` or `f2-g02` are also supported via `?anchor=<id>`.)
 */
export const INDOOR_QR_ANCHOR_IDS = [
  'f1-lift',
  'f1-stairs-w',
  'f1-stairs-e',
  'f2-lift',
  'f2-stairs-w',
  'f2-stairs-e',
  'f3-lift',
  'f4-lift',
] as const;

export function buildAnchorInfoFromHotspot(
  hotspot: IndoorHotspot,
  method: IndoorAnchorInfo['method']
): IndoorAnchorInfo {
  const isJunction = hotspot.type === 'lift' || hotspot.type === 'stairs';
  const precision: IndoorAnchorPrecision =
    method === 'outdoor-transition'
      ? 'outdoor-transition'
      : isJunction
        ? 'corridor-anchor'
        : 'room-anchor';

  const label = isJunction
    ? `Near ${hotspot.name} (Floor ${hotspot.floor})`
    : `Near ${hotspot.code} (${hotspot.name})`;

  const precisionNote =
    precision === 'outdoor-transition'
      ? 'Set automatically from your completed outdoor route to Main Block entrance.'
      : precision === 'corridor-anchor'
        ? `Floor ${hotspot.floor} ${hotspot.type === 'lift' ? 'lift lobby' : 'staircase landing'} QR anchor — does not claim a specific room doorway.`
        : `Verified room-level QR anchor on Floor ${hotspot.floor} (${hotspot.wing}).`;

  return {
    hotspot,
    floor: hotspot.floor,
    precision,
    method,
    label,
    precisionNote,
  };
}

/** Validates an anchor ID against actual hotspots — never fabricates rooms or floors */
export function resolveIndoorAnchorId(anchorId: string | null | undefined): IndoorHotspot | null {
  if (!anchorId) return null;
  return getIndoorHotspotById(anchorId.trim()) ?? null;
}

export function saveSessionIndoorAnchor(hotspotId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(ANCHOR_SESSION_KEY, hotspotId);
  } catch {
    // ignore storage errors
  }
}

export function clearSessionIndoorAnchor(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(ANCHOR_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getSessionIndoorAnchorId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(ANCHOR_SESSION_KEY);
  } catch {
    return null;
  }
}

/**
 * Pure deterministic indoor anchor resolver (unit-testable without browser APIs):
 * Priority: explicit URL QR anchor -> active session QR anchor -> outdoor-to-indoor handoff.
 */
export function resolveAnchorDeterministically(options: {
  urlAnchorId?: string | null;
  sessionAnchorId?: string | null;
  transitionHotspotId?: string | null;
}): IndoorAnchorInfo | null {
  const fromUrl = resolveIndoorAnchorId(options.urlAnchorId);
  if (fromUrl) return buildAnchorInfoFromHotspot(fromUrl, 'qr-anchor');

  const fromSession = resolveIndoorAnchorId(options.sessionAnchorId);
  if (fromSession) return buildAnchorInfoFromHotspot(fromSession, 'session-qr');

  const fromTransition = resolveIndoorAnchorId(options.transitionHotspotId);
  if (fromTransition) return buildAnchorInfoFromHotspot(fromTransition, 'outdoor-transition');

  return null;
}

/**
 * Attempts automatic indoor source detection:
 * 1. Explicit scanned indoor QR anchor (`?anchor=<id>`)
 * 2. Previously scanned indoor QR anchor in this browser session
 * 3. Outdoor-to-indoor transition anchor (when arriving via `/navigate`)
 * 4. Opt-in GPS fallback — honestly reports building-level proximity ONLY and never
 *    pretends ordinary GPS can distinguish indoor rooms or floors.
 */
export async function detectAutomaticIndoorSource(options: {
  buildings: CampusBuilding[];
  urlAnchorId?: string | null;
  transitionHotspotId?: string | null;
  tryGps?: boolean;
}): Promise<AutoIndoorSourceResult> {
  const direct = resolveAnchorDeterministically({
    urlAnchorId: options.urlAnchorId,
    sessionAnchorId: getSessionIndoorAnchorId(),
    transitionHotspotId: options.transitionHotspotId,
  });

  if (direct) {
    if (direct.method === 'qr-anchor') {
      saveSessionIndoorAnchor(direct.hotspot.id);
    }
    return {
      status: 'detected',
      anchor: direct,
      gpsResult: null,
      headline: `Your current location: ${direct.label}.`,
      message: direct.precisionNote,
    };
  }

  if (!options.tryGps) {
    return {
      status: 'undetected',
      anchor: null,
      gpsResult: null,
      headline: 'Current location not detected',
      message: UNDETECTED_INDOOR_MESSAGE,
    };
  }

  const gps = await locateNearestCampusBuilding(options.buildings);
  const insideMainBlockCluster =
    gps.ok &&
    gps.nearestBuilding &&
    ['adm', 'lib', 'hum', 'phy'].includes(gps.nearestBuilding.id);

  if (insideMainBlockCluster && gps.nearestBuilding) {
    return {
      status: 'needs-floor-qr',
      anchor: null,
      gpsResult: gps,
      headline: 'Near VIIT Main Block — scan a floor QR code',
      message: `GPS shows you are near ${gps.nearestBuilding.name} (accuracy: ${gps.accuracyMeters ?? '?'}m), but ordinary GPS cannot identify your exact floor or room. Please scan the nearest indoor floor or room QR code.`,
    };
  }

  return {
    status: 'undetected',
    anchor: null,
    gpsResult: gps,
    headline: gps.status === 'permission-denied' ? 'Location permission required' : 'Current location not detected',
    message: `${UNDETED_DETAIL(gps)}`,
  };
}

function UNDETED_DETAIL(gps: CampusGpsResult): string {
  if (gps.status === 'permission-denied') {
    return `${UNDETECTED_INDOOR_MESSAGE} (Allow location access in browser settings or scan a floor QR code.)`;
  }
  if (gps.status === 'outside-campus') {
    return `${UNDETECTED_INDOOR_MESSAGE} (Device appears outside VIIT campus.)`;
  }
  if (gps.status === 'poor-accuracy' && typeof gps.accuracyMeters === 'number') {
    return `${UNDETECTED_INDOOR_MESSAGE} (GPS accuracy is ${gps.accuracyMeters}m — too imprecise for indoor matching.)`;
  }
  return UNDETECTED_INDOOR_MESSAGE;
}
