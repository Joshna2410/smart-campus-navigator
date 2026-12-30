import { LocationCategory } from '../types/campus';

export type VerificationStatus =
  | 'official-documented'
  | 'map-reference'
  | 'approximate'
  | 'pending-field-verification';

export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'unverified';

export type SourceType =
  | 'official-pdf'
  | 'official-website'
  | 'openstreetmap'
  | 'wikimapia'
  | 'field-survey-gps'
  | 'placeholder-relative';

export interface EntrancePoint {
  id: string;
  label: string;
  latitude: number | null;
  longitude: number | null;
  accessible: boolean;
  verified: boolean;
}

/**
 * Future-ready verified dataset record for VIIT campus locations.
 * Updating coordinates, entrances, accessibility notes, photos, or 360° scenes
 * only requires editing data files — zero component rewrites required.
 */
export interface VerifiedLocationRecord {
  id: string;
  name: string;
  shortCode: string;
  category: LocationCategory | 'landmark' | 'sports' | 'transport';
  latitude: number | null;
  longitude: number | null;
  sourceUrl: string;
  sourceType: SourceType;
  confidence: ConfidenceLevel;
  verificationStatus: VerificationStatus;
  notes: string;
  /** Optional entrance / exit coordinates for phone-GPS upgrades */
  entrances: EntrancePoint[];
  /** Optional accessibility route notes */
  accessibilityNotes: string;
  /** Link to centralized image manifest (`src/data/imageManifest.ts`) */
  imageManifestId: string | null;
  /** Optional matching simulated/genuine 360° scene ID (`src/data/panoramaData.ts`) */
  sceneId: string | null;
  /** Linked map building ID when placed on Leaflet map */
  mapBuildingId: string | null;
}

export interface GeoJsonPathFeatureProperties {
  id: string;
  pathName: string;
  verified: boolean;
  accessible: boolean;
  covered: boolean;
  surface: 'paved' | 'concrete' | 'unpaved' | 'stairs' | 'ramp';
  source: string;
  notes?: string;
}

export interface CampusPathsGeoJson {
  type: 'FeatureCollection';
  metadata: {
    campus: string;
    lastUpdated: string;
    status: string;
    instructions: string;
  };
  features: Array<{
    type: 'Feature';
    properties: GeoJsonPathFeatureProperties;
    geometry: {
      type: 'LineString';
      coordinates: Array<[number, number]>; // [longitude, latitude] per GeoJSON spec
    };
  }>;
}

export const VERIFICATION_BADGE_META: Record<
  VerificationStatus,
  { label: string; shortLabel: string; bgClass: string; textClass: string; borderClass: string; color: string }
> = {
  'official-documented': {
    label: 'Official Documented',
    shortLabel: 'Official',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-800',
    borderClass: 'border-emerald-300',
    color: '#059669',
  },
  'map-reference': {
    label: 'Map Reference',
    shortLabel: 'Map Ref',
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-800',
    borderClass: 'border-blue-300',
    color: '#1d4ed8',
  },
  approximate: {
    label: 'Approximate Position',
    shortLabel: 'Approx.',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-300',
    color: '#d97706',
  },
  'pending-field-verification': {
    label: 'Pending Field Verification',
    shortLabel: 'Pending',
    bgClass: 'bg-slate-100',
    textClass: 'text-slate-700',
    borderClass: 'border-slate-300',
    color: '#64748b',
  },
};
