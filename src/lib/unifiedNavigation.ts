import {
  DEFAULT_INDOOR_START_ID,
  FloorNumber,
  IndoorHotspot,
  getIndoorHotspotById,
} from '../data/academicBlockFloorPlans';
import { CampusBuilding, RouteResult } from '../types/campus';
import { IndoorRouteResult, computeIndoorRoute } from './indoorPathfinding';
import { computeCampusRoute } from './pathfinding';
import {
  VoiceLanguage,
  buildSpokenInstruction,
  getArrivalAnnouncement,
  getArrivalPendingPrompt,
  getEntranceTransitionAnnouncement,
  getFloorChangeAnnouncement,
  getWelcomeAnnouncement,
} from './voiceGuidance';

export type UnifiedStepPhase = 'outdoor' | 'transition' | 'indoor';

export interface UnifiedStep {
  index: number;
  phase: UnifiedStepPhase;
  kind: 'start' | 'walk' | 'entrance' | 'corridor' | 'lift' | 'stairs' | 'arrive';
  title: string;
  detail: string;
  spokenByLang: (lang: VoiceLanguage) => string;
  pendingPromptByLang?: (lang: VoiceLanguage) => string;
  requiresArrivalConfirm?: boolean;
  distanceMeters?: number;
  outdoorRemainingMeters?: number;
  /** Active indoor floor to show when phase is 'transition' or 'indoor' */
  floor?: FloorNumber;
  /** Target floor after a lift/stair step */
  targetFloor?: FloorNumber;
}

export interface UnifiedJourney {
  ok: boolean;
  startBuilding: CampusBuilding;
  mainBlock: CampusBuilding;
  targetRoom: IndoorHotspot;
  outdoorRoute: RouteResult | null;
  indoorRoute: IndoorRouteResult;
  steps: UnifiedStep[];
  outdoorDistanceMeters: number;
  outdoorMinutes: number;
  alreadyInside: boolean;
  liftOnly: boolean;
  error?: string;
}

/**
 * Builds ONE continuous guided outdoor + indoor journey from any campus building
 * to any of the 106 rooms inside VIIT Main Block (Floors 1–4).
 * Reuses existing `computeCampusRoute` and `computeIndoorRoute` with ZERO invented paths.
 */
export function buildUnifiedJourney(
  startBuilding: CampusBuilding,
  mainBlock: CampusBuilding,
  targetRoom: IndoorHotspot,
  options?: { liftOnly?: boolean }
): UnifiedJourney {
  const liftOnly = Boolean(options?.liftOnly);
  const entranceLift = getIndoorHotspotById(DEFAULT_INDOOR_START_ID)!;
  const alreadyInside = startBuilding.id === mainBlock.id;

  const indoorRoute = computeIndoorRoute(entranceLift, targetRoom, { liftOnly });
  if (!indoorRoute.found) {
    return {
      ok: false,
      startBuilding,
      mainBlock,
      targetRoom,
      outdoorRoute: null,
      indoorRoute,
      steps: [],
      outdoorDistanceMeters: 0,
      outdoorMinutes: 0,
      alreadyInside,
      liftOnly,
      error: indoorRoute.error ?? 'No indoor route available to this room.',
    };
  }

  let outdoorRoute: RouteResult | null = null;
  if (!alreadyInside) {
    outdoorRoute = computeCampusRoute(startBuilding, mainBlock);
    if (!outdoorRoute.found) {
      return {
        ok: false,
        startBuilding,
        mainBlock,
        targetRoom,
        outdoorRoute,
        indoorRoute,
        steps: [],
        outdoorDistanceMeters: 0,
        outdoorMinutes: 0,
        alreadyInside,
        liftOnly,
        error: outdoorRoute.error ?? `Outdoor path from ${startBuilding.name} to ${mainBlock.name} is pending.`,
      };
    }
  }

  const steps: UnifiedStep[] = [];
  const outdoorDist = outdoorRoute?.totalDistanceMeters ?? 0;
  const outdoorMins = outdoorRoute?.estimatedMinutes ?? 0;

  if (outdoorRoute) {
    // Unified welcome step
    steps.push({
      index: steps.length,
      phase: 'outdoor',
      kind: 'start',
      title: `Start at ${startBuilding.name}`,
      detail: `Heading to ${targetRoom.code} ${targetRoom.name} (Floor ${targetRoom.floor}) · Outdoor walk: ${outdoorDist} m (~${outdoorMins} min)`,
      distanceMeters: 0,
      outdoorRemainingMeters: outdoorDist,
      spokenByLang: (lang) =>
        getWelcomeAnnouncement(
          startBuilding.name,
          `${targetRoom.name} on Floor ${targetRoom.floor}`,
          outdoorDist,
          outdoorMins,
          lang
        ),
    });

    // Intermediate outdoor turn/walk steps (skip start & arrive since transition replaces arrive)
    let walked = 0;
    for (const st of outdoorRoute.steps) {
      if (st.maneuver === 'start' || st.maneuver === 'arrive') continue;
      const remaining = Math.max(0, outdoorDist - walked);
      walked += st.distanceMeters;
      steps.push({
        index: steps.length,
        phase: 'outdoor',
        kind: 'walk',
        title: st.instruction,
        detail: st.detail,
        distanceMeters: st.distanceMeters,
        outdoorRemainingMeters: remaining,
        spokenByLang: (lang) => buildSpokenInstruction(outdoorRoute!, st, lang),
      });
    }

    // Automatic outdoor -> indoor entrance handoff step
    steps.push({
      index: steps.length,
      phase: 'transition',
      kind: 'entrance',
      title: `Enter ${mainBlock.name}`,
      detail: `Switching to Floor Plan guidance — start from ${entranceLift.name} (Floor 1)`,
      outdoorRemainingMeters: 0,
      floor: 1,
      spokenByLang: (lang) => getEntranceTransitionAnnouncement(mainBlock.name, targetRoom.floor, lang),
    });
  } else {
    // User is already inside Main Block
    steps.push({
      index: steps.length,
      phase: 'transition',
      kind: 'start',
      title: `Start at ${entranceLift.name} (Floor 1)`,
      detail: `Guiding indoors to ${targetRoom.code} — ${targetRoom.name} (Floor ${targetRoom.floor})`,
      floor: 1,
      spokenByLang: (lang) =>
        getWelcomeAnnouncement(
          `${entranceLift.name} on Floor 1`,
          `${targetRoom.code} ${targetRoom.name}`,
          null,
          null,
          lang
        ),
    });
  }

  // Indoor corridor + floor-change steps (skip indoor start & arrive — handled cleanly here)
  for (const st of indoorRoute.steps) {
    if (st.kind === 'start' || st.kind === 'arrive') continue;
    steps.push({
      index: steps.length,
      phase: 'indoor',
      kind: st.kind,
      title: st.instruction,
      detail: st.detail,
      floor: st.floor,
      targetFloor: st.targetFloor,
      spokenByLang: (lang) => {
        if ((st.kind === 'lift' || st.kind === 'stairs') && st.targetFloor) {
          const roomRef =
            st.targetFloor === targetRoom.floor
              ? { code: targetRoom.code, name: targetRoom.name }
              : undefined;
          return getFloorChangeAnnouncement(st.kind, st.floor, st.targetFloor, lang, roomRef);
        }
        if (lang === 'hi') return `फ्लोर ${st.floor} पर आगे बढ़ें: ${st.instruction}।`;
        if (lang === 'te') return `ఫ్లోర్ ${st.floor} లో కొనసాగండి: ${st.instruction}.`;
        return `${st.instruction} on Floor ${st.floor}.`;
      },
    });
  }

  // Final arrival step at the exact room (gated behind user confirmation — never falsely auto-announced)
  steps.push({
    index: steps.length,
    phase: 'indoor',
    kind: 'arrive',
    title: `Arrive at ${targetRoom.code} — ${targetRoom.name}`,
    detail: `Floor ${targetRoom.floor} · ${targetRoom.wing}`,
    floor: targetRoom.floor,
    requiresArrivalConfirm: true,
    pendingPromptByLang: (lang) =>
      getArrivalPendingPrompt(`${targetRoom.code} ${targetRoom.name}`, lang),
    spokenByLang: (lang) =>
      getArrivalAnnouncement(`${targetRoom.code}, ${targetRoom.name}`, targetRoom.id, lang),
  });

  return {
    ok: true,
    startBuilding,
    mainBlock,
    targetRoom,
    outdoorRoute,
    indoorRoute,
    steps,
    outdoorDistanceMeters: outdoorDist,
    outdoorMinutes: outdoorMins,
    alreadyInside,
    liftOnly,
  };
}
