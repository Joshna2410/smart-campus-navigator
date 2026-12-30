const FAVORITES_KEY = 'viit_favorite_locations_v1';
const RECENTS_KEY = 'viit_recent_locations_v1';
const MAX_RECENTS = 6;
const UPDATE_EVENT = 'viit-visitor-prefs-updated';

function readIds(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeIds(key: string, ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function getFavoriteLocationIds(): string[] {
  return readIds(FAVORITES_KEY);
}

export function toggleFavoriteLocation(id: string): boolean {
  const current = readIds(FAVORITES_KEY);
  const exists = current.includes(id);
  const next = exists ? current.filter((x) => x !== id) : [id, ...current];
  writeIds(FAVORITES_KEY, next);
  return !exists;
}

export function getRecentLocationIds(): string[] {
  return readIds(RECENTS_KEY);
}

export function recordRecentLocationView(id: string): void {
  if (!id) return;
  const current = readIds(RECENTS_KEY).filter((x) => x !== id);
  const next = [id, ...current].slice(0, MAX_RECENTS);
  writeIds(RECENTS_KEY, next);
}

export function subscribeVisitorPrefs(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => cb();
  window.addEventListener(UPDATE_EVENT, handler);
  return () => window.removeEventListener(UPDATE_EVENT, handler);
}

export function buildAbsoluteLocationUrl(buildingId: string, routeStartId?: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  const path =
    routeStartId && routeStartId !== buildingId
      ? `/map?from=${encodeURIComponent(routeStartId)}&to=${encodeURIComponent(buildingId)}`
      : `/map?dest=${encodeURIComponent(buildingId)}`;
  return `${origin}${path}`;
}

export async function shareOrCopyText(
  title: string,
  text: string,
  url?: string
): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(url ? { title, text, url } : { title, text });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'failed';
      // fall through to clipboard
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
  return 'failed';
}
