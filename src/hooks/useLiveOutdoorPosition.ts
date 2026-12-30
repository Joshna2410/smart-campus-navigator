import { useCallback, useEffect, useRef, useState } from 'react';
import { haversineMeters } from '../data/campusData';
import {
  CampusGpsResult,
  MODERATE_ACCURACY_THRESHOLD_METERS,
  STALE_FIX_AFTER_MS,
  TrackedGpsPoint,
  distanceToPolylineMeters,
  evaluateCampusPosition,
  isImplausibleJump,
  isOffRoute,
  smoothGpsPosition,
} from '../lib/geolocation';
import { CampusBuilding } from '../types/campus';

export interface LiveOutdoorPositionState {
  tracking: boolean;
  position: TrackedGpsPoint | null;
  evaluation: CampusGpsResult | null;
  stale: boolean;
  warning: string | null;
  distanceToRouteMeters: number | null;
  offRoute: boolean;
  remainingToGoalMeters: number | null;
  nearGoal: boolean;
  retry: () => void;
}

interface UseLiveOutdoorPositionOptions {
  /** Only starts `watchPosition()` when true (active outdoor navigation). */
  active: boolean;
  buildings: CampusBuilding[];
  routeCoordinates: Array<[number, number]>;
  goalCoordinates?: [number, number] | null;
  goalRadiusMeters?: number;
}

/**
 * Privacy-first live GPS tracking hook for ACTIVE outdoor navigation ONLY.
 * - Uses `navigator.geolocation.watchPosition` exclusively while `active === true`.
 * - Always clears the watch when inactive, cancelled, indoors, or unmounted.
 * - Smooths small jitter, rejects implausible jumps, preserves last valid fix marked
 *   `stale` on dropouts, and flags genuine off-route deviations without auto-spamming recalculations.
 */
export function useLiveOutdoorPosition({
  active,
  buildings,
  routeCoordinates,
  goalCoordinates,
  goalRadiusMeters = 30,
}: UseLiveOutdoorPositionOptions): LiveOutdoorPositionState {
  const [position, setPosition] = useState<TrackedGpsPoint | null>(null);
  const [evaluation, setEvaluation] = useState<CampusGpsResult | null>(null);
  const [stale, setStale] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const watchIdRef = useRef<number | null>(null);
  const staleTimerRef = useRef<number | null>(null);
  const lastValidRef = useRef<TrackedGpsPoint | null>(null);
  const buildingsRef = useRef(buildings);
  buildingsRef.current = buildings;

  const clearWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (staleTimerRef.current !== null) {
      window.clearTimeout(staleTimerRef.current);
      staleTimerRef.current = null;
    }
  }, []);

  const scheduleStaleTimer = useCallback(() => {
    if (staleTimerRef.current !== null) window.clearTimeout(staleTimerRef.current);
    staleTimerRef.current = window.setTimeout(() => {
      if (lastValidRef.current) {
        setStale(true);
        setWarning('No fresh GPS update received — showing your last known position (stale).');
      }
    }, STALE_FIX_AFTER_MS);
  }, []);

  useEffect(() => {
    if (!active) {
      clearWatch();
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setWarning('GPS tracking is unavailable in this browser — continuing with step-by-step guidance.');
      return;
    }

    setWarning(null);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const raw: TrackedGpsPoint = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyMeters: Math.round(pos.coords.accuracy || 0),
          timestamp: pos.timestamp || Date.now(),
        };

        // Reject wild jumps while preserving last valid fix marked stale
        if (isImplausibleJump(lastValidRef.current, raw)) {
          setStale(true);
          setWarning('Ignored an unexpected GPS jump — keeping your last valid position.');
          return;
        }

        // Flag poor accuracy without discarding last good fix
        if (raw.accuracyMeters > MODERATE_ACCURACY_THRESHOLD_METERS) {
          setStale(Boolean(lastValidRef.current));
          setWarning(`GPS accuracy dropped to ±${raw.accuracyMeters}m — holding your last reliable position.`);
          return;
        }

        const smoothed = smoothGpsPosition(lastValidRef.current, raw);
        lastValidRef.current = smoothed;
        setPosition(smoothed);
        setStale(false);
        scheduleStaleTimer();

        const evalRes = evaluateCampusPosition(
          smoothed.latitude,
          smoothed.longitude,
          smoothed.accuracyMeters,
          buildingsRef.current
        );
        setEvaluation({ ...evalRes, timestamp: smoothed.timestamp });

        if (evalRes.status === 'outside-campus') {
          setWarning('You appear outside the VIIT campus boundary.');
        } else if (evalRes.status === 'moderate-accuracy') {
          setWarning(`Moderate GPS accuracy (±${smoothed.accuracyMeters}m) — position is approximate.`);
        } else {
          setWarning(null);
        }
      },
      (err) => {
        if (lastValidRef.current) setStale(true);
        if (err.code === err.PERMISSION_DENIED) {
          setWarning('Location permission denied — continuing with guided steps.');
        } else if (err.code === err.TIMEOUT) {
          setWarning('GPS signal timed out — retrying automatically.');
        } else {
          setWarning('GPS signal temporarily unavailable.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 5000,
      }
    );

    return clearWatch;
  }, [active, retryTick, clearWatch, scheduleStaleTimer]);

  const distanceToRouteMeters =
    position && routeCoordinates.length >= 2
      ? distanceToPolylineMeters([position.latitude, position.longitude], routeCoordinates)
      : null;

  const offRoute =
    Boolean(position && !stale && routeCoordinates.length >= 2) &&
    isOffRoute([position!.latitude, position!.longitude], routeCoordinates);

  const remainingToGoalMeters =
    position && goalCoordinates
      ? Math.round(haversineMeters([position.latitude, position.longitude], goalCoordinates))
      : null;

  // Trigger outdoor->indoor entrance prompt ONLY with fresh, accurate fix near Main Block entrance
  const nearGoal = Boolean(
    position &&
      !stale &&
      position.accuracyMeters <= 50 &&
      remainingToGoalMeters !== null &&
      remainingToGoalMeters <= goalRadiusMeters
  );

  const retry = useCallback(() => {
    setWarning(null);
    setRetryTick((t) => t + 1);
  }, []);

  return {
    tracking: active && watchIdRef.current !== null,
    position,
    evaluation,
    stale,
    warning,
    distanceToRouteMeters,
    offRoute,
    remainingToGoalMeters,
    nearGoal,
    retry,
  };
}
