import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CAMPUS_BUILDINGS, CATEGORY_LIST } from '../data/campusData';
import { GLOBAL_FALLBACK_IMAGE } from '../data/imageManifest';
import { CampusBuilding, LocationCategory } from '../types/campus';

const STORAGE_KEY = 'viit_campus_locations_v1';
const VALID_CATEGORIES = new Set<string>(CATEGORY_LIST);
const VALID_STATUSES = new Set<string>(['Open', 'Quiet', 'Busy', '24/7']);
const ID_REGEX = /^[a-z0-9][a-z0-9-]{1,40}$/;

export interface LocationInput {
  id: string;
  name: string;
  shortCode?: string;
  category: LocationCategory;
  description: string;
  latitude: number;
  longitude: number;
  imageUrl?: string;
  openingHours?: string;
  capacity?: string;
  status?: CampusBuilding['status'];
}

export interface ActionResult {
  ok: boolean;
  error?: string;
  building?: CampusBuilding;
}

interface CampusDataContextValue {
  buildings: CampusBuilding[];
  seedIds: Set<string>;
  hasCustomChanges: boolean;
  storageNotice: string | null;
  getBuildingById: (id: string) => CampusBuilding | undefined;
  addBuilding: (input: LocationInput) => ActionResult;
  updateBuilding: (id: string, input: Omit<LocationInput, 'id'>) => ActionResult;
  deleteBuilding: (id: string) => ActionResult;
  restoreDefaults: () => void;
}

const CampusDataContext = createContext<CampusDataContextValue | null>(null);

function makeRectFootprint(lat: number, lng: number, dLat = 0.00011, dLng = 0.00013): [number, number][] {
  return [
    [Number((lat + dLat).toFixed(6)), Number((lng - dLng).toFixed(6))],
    [Number((lat + dLat).toFixed(6)), Number((lng + dLng).toFixed(6))],
    [Number((lat - dLat).toFixed(6)), Number((lng + dLng).toFixed(6))],
    [Number((lat - dLat).toFixed(6)), Number((lng - dLng).toFixed(6))],
  ];
}

function isValidBuildingRecord(item: unknown): item is CampusBuilding {
  if (!item || typeof item !== 'object') return false;
  const b = item as Record<string, unknown>;
  return (
    typeof b.id === 'string' &&
    b.id.trim().length >= 2 &&
    typeof b.name === 'string' &&
    b.name.trim().length > 0 &&
    typeof b.shortCode === 'string' &&
    typeof b.category === 'string' &&
    VALID_CATEGORIES.has(b.category) &&
    typeof b.description === 'string' &&
    typeof b.latitude === 'number' &&
    Number.isFinite(b.latitude) &&
    b.latitude >= -90 &&
    b.latitude <= 90 &&
    typeof b.longitude === 'number' &&
    Number.isFinite(b.longitude) &&
    b.longitude >= -180 &&
    b.longitude <= 180 &&
    typeof b.entryNodeId === 'string' &&
    typeof b.openingHours === 'string' &&
    typeof b.floors === 'number' &&
    Number.isFinite(b.floors) &&
    typeof b.capacity === 'string' &&
    typeof b.status === 'string' &&
    VALID_STATUSES.has(b.status) &&
    Array.isArray(b.facilities) &&
    Array.isArray(b.rooms) &&
    typeof b.imageUrl === 'string' &&
    Array.isArray(b.footprint) &&
    b.footprint.length >= 3
  );
}

function loadInitialBuildings(): {
  buildings: CampusBuilding[];
  hasCustomChanges: boolean;
  notice: string | null;
} {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { buildings: CAMPUS_BUILDINGS, hasCustomChanges: false, notice: null };
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
      return {
        buildings: CAMPUS_BUILDINGS,
        hasCustomChanges: false,
        notice: 'Stored campus data was empty or invalid. Restored original 15 campus locations.',
      };
    }
    const valid = parsed.filter(isValidBuildingRecord);
    const uniqueIds = new Set(valid.map((b) => b.id));
    if (valid.length !== parsed.length || uniqueIds.size !== valid.length) {
      window.localStorage.removeItem(STORAGE_KEY);
      return {
        buildings: CAMPUS_BUILDINGS,
        hasCustomChanges: false,
        notice: 'Stored campus data was corrupted. Restored original 15 campus locations.',
      };
    }
    return { buildings: valid, hasCustomChanges: true, notice: null };
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return {
      buildings: CAMPUS_BUILDINGS,
      hasCustomChanges: false,
      notice: 'Unable to parse saved campus data. Restored original 15 campus locations.',
    };
  }
}

function persistBuildings(list: CampusBuilding[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function deriveShortCode(name: string, id: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }
  return (id || name).replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'LOC';
}

function validateCommonFields(input: Omit<LocationInput, 'id'>): string | null {
  if (!input.name.trim()) return 'Location name is required.';
  if (!VALID_CATEGORIES.has(input.category)) return 'Please choose a valid category.';
  if (!input.description.trim()) return 'Description is required.';
  if (!Number.isFinite(input.latitude) || input.latitude < -90 || input.latitude > 90) {
    return 'Latitude must be a valid number between -90 and 90.';
  }
  if (!Number.isFinite(input.longitude) || input.longitude < -180 || input.longitude > 180) {
    return 'Longitude must be a valid number between -180 and 180.';
  }
  const url = input.imageUrl?.trim();
  if (url && !url.startsWith('/') && !url.startsWith('https://') && !url.startsWith('http://')) {
    return 'Image URL must start with "/", "https://", or "http://".';
  }
  return null;
}

export const CampusDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialBuildings(), []);
  const [buildings, setBuildings] = useState<CampusBuilding[]>(initial.buildings);
  const [hasCustomChanges, setHasCustomChanges] = useState<boolean>(initial.hasCustomChanges);
  const [storageNotice, setStorageNotice] = useState<string | null>(initial.notice);
  const seedIds = useMemo(() => new Set(CAMPUS_BUILDINGS.map((b) => b.id)), []);

  const getBuildingById = useCallback(
    (id: string) => buildings.find((b) => b.id === id),
    [buildings]
  );

  const addBuilding = useCallback(
    (input: LocationInput): ActionResult => {
      const id = input.id.trim().toLowerCase();
      if (!ID_REGEX.test(id)) {
        return {
          ok: false,
          error: 'Unique ID must be 2–41 lowercase letters, numbers, or hyphens (e.g. "innovation-hub").',
        };
      }
      if (buildings.some((b) => b.id === id)) {
        return {
          ok: false,
          error: `A location with ID "${id}" already exists. Please choose a unique ID.`,
        };
      }
      const fieldError = validateCommonFields(input);
      if (fieldError) return { ok: false, error: fieldError };

      const lat = Number(input.latitude.toFixed(6));
      const lng = Number(input.longitude.toFixed(6));
      const newBuilding: CampusBuilding = {
        id,
        name: input.name.trim(),
        shortCode: (input.shortCode?.trim() || deriveShortCode(input.name, id)).toUpperCase().slice(0, 6),
        category: input.category,
        description: input.description.trim(),
        latitude: lat,
        longitude: lng,
        // Never fabricate pedestrian walking paths for newly added locations
        entryNodeId: '',
        openingHours: input.openingHours?.trim() || 'Added via Admin Panel · verify hours on site',
        floors: 0,
        capacity: input.capacity?.trim() || 'Campus Location',
        status: input.status && VALID_STATUSES.has(input.status) ? input.status : 'Open',
        facilities: ['Added via Admin Panel'],
        rooms: ['Walking path pending field survey before enabling route lines'],
        imageUrl: input.imageUrl?.trim() || GLOBAL_FALLBACK_IMAGE,
        footprint: makeRectFootprint(lat, lng),
      };

      const next = [...buildings, newBuilding];
      setBuildings(next);
      setHasCustomChanges(true);
      setStorageNotice(null);
      persistBuildings(next);
      return { ok: true, building: newBuilding };
    },
    [buildings]
  );

  const updateBuilding = useCallback(
    (id: string, input: Omit<LocationInput, 'id'>): ActionResult => {
      const existing = buildings.find((b) => b.id === id);
      if (!existing) {
        return { ok: false, error: `Location "${id}" was not found.` };
      }
      const fieldError = validateCommonFields(input);
      if (fieldError) return { ok: false, error: fieldError };

      const lat = Number(input.latitude.toFixed(6));
      const lng = Number(input.longitude.toFixed(6));
      const coordsChanged = lat !== existing.latitude || lng !== existing.longitude;

      const updated: CampusBuilding = {
        ...existing,
        name: input.name.trim(),
        shortCode: (input.shortCode?.trim() || existing.shortCode).toUpperCase().slice(0, 6),
        category: input.category,
        description: input.description.trim(),
        latitude: lat,
        longitude: lng,
        imageUrl: input.imageUrl?.trim() || existing.imageUrl || GLOBAL_FALLBACK_IMAGE,
        openingHours: input.openingHours?.trim() || existing.openingHours,
        capacity: input.capacity?.trim() || existing.capacity,
        status: input.status && VALID_STATUSES.has(input.status) ? input.status : existing.status,
        // Preserve original OSM building footprint unless coordinates actually moved
        footprint: coordsChanged ? makeRectFootprint(lat, lng) : existing.footprint,
        // Preserve existing verified entryNodeId (never invent or break route connections)
        entryNodeId: existing.entryNodeId,
      };

      const next = buildings.map((b) => (b.id === id ? updated : b));
      setBuildings(next);
      setHasCustomChanges(true);
      setStorageNotice(null);
      persistBuildings(next);
      return { ok: true, building: updated };
    },
    [buildings]
  );

  const deleteBuilding = useCallback(
    (id: string): ActionResult => {
      const target = buildings.find((b) => b.id === id);
      if (!target) {
        return { ok: false, error: `Location "${id}" was not found.` };
      }
      if (buildings.length <= 1) {
        return { ok: false, error: 'At least one campus location must remain.' };
      }
      const next = buildings.filter((b) => b.id !== id);
      setBuildings(next);
      setHasCustomChanges(true);
      setStorageNotice(null);
      persistBuildings(next);
      return { ok: true, building: target };
    },
    [buildings]
  );

  const restoreDefaults = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setBuildings(CAMPUS_BUILDINGS);
    setHasCustomChanges(false);
    setStorageNotice(null);
  }, []);

  const value = useMemo<CampusDataContextValue>(
    () => ({
      buildings,
      seedIds,
      hasCustomChanges,
      storageNotice,
      getBuildingById,
      addBuilding,
      updateBuilding,
      deleteBuilding,
      restoreDefaults,
    }),
    [
      buildings,
      seedIds,
      hasCustomChanges,
      storageNotice,
      getBuildingById,
      addBuilding,
      updateBuilding,
      deleteBuilding,
      restoreDefaults,
    ]
  );

  return <CampusDataContext.Provider value={value}>{children}</CampusDataContext.Provider>;
};

export function useCampusData(): CampusDataContextValue {
  const ctx = useContext(CampusDataContext);
  if (!ctx) {
    throw new Error('useCampusData must be used inside <CampusDataProvider>');
  }
  return ctx;
}
