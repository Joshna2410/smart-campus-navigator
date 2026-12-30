import { CAMPUS_META, haversineMeters, ROUTE_EDGES, ROUTE_NODES } from '../data/campusData';
import { CampusBuilding, RouteEdge, RouteNode, RouteResult, RouteStep } from '../types/campus';

function bearingDegrees(from: [number, number], to: [number, number]): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const lat1 = toRad(from[0]);
  const lat2 = toRad(to[0]);
  const dLng = toRad(to[1] - from[1]);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function compassDirection(bearing: number): string {
  const dirs = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  return dirs[Math.round(bearing / 45) % 8];
}

function turnInfo(prev: number, next: number): { maneuver: RouteStep['maneuver']; verb: string } {
  const diff = ((next - prev + 540) % 360) - 180;
  if (Math.abs(diff) < 28) return { maneuver: 'straight', verb: 'Continue straight' };
  if (diff >= 28 && diff < 120) return { maneuver: 'right', verb: 'Turn right' };
  if (diff <= -28 && diff > -120) return { maneuver: 'left', verb: 'Turn left' };
  return diff >= 120
    ? { maneuver: 'right', verb: 'Turn sharp right' }
    : { maneuver: 'left', verb: 'Turn sharp left' };
}

/**
 * Computes the shortest walkable path between two campus buildings using A* search
 * over connected campus walkways (`ROUTE_NODES` & `ROUTE_EDGES`).
 */
export function computeCampusRoute(
  start: CampusBuilding,
  end: CampusBuilding,
  nodes: RouteNode[] = ROUTE_NODES,
  edges: RouteEdge[] = ROUTE_EDGES
): RouteResult {
  if (start.id === end.id) {
    return {
      found: false,
      start,
      end,
      nodes: [],
      coordinates: [],
      totalDistanceMeters: 0,
      estimatedMinutes: 0,
      coveredCount: 0,
      steps: [],
      error: 'Please choose two different locations to calculate a route.',
    };
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const adj = new Map<string, Array<{ to: string; edge: RouteEdge }>>();
  for (const n of nodes) adj.set(n.id, []);
  for (const e of edges) {
    adj.get(e.from)?.push({ to: e.to, edge: e });
    adj.get(e.to)?.push({ to: e.from, edge: e });
  }

  const goal = end.entryNodeId ? nodeMap.get(end.entryNodeId) : undefined;
  const startNode = start.entryNodeId ? nodeMap.get(start.entryNodeId) : undefined;
  if (!startNode || !goal) {
    const missingNames = [
      !startNode ? start.name : null,
      !goal ? end.name : null,
    ].filter(Boolean);
    return {
      found: false,
      start,
      end,
      nodes: [],
      coordinates: [],
      totalDistanceMeters: 0,
      estimatedMinutes: 0,
      coveredCount: 0,
      steps: [],
      error: `Verified pedestrian walking path data is not yet available for ${missingNames.join(
        ' and '
      )}. No route line is generated until the walking connection is surveyed on site.`,
    };
  }

  const heuristic = (id: string) => {
    const n = nodeMap.get(id)!;
    return haversineMeters([n.latitude, n.longitude], [goal.latitude, goal.longitude]);
  };

  const open = new Set<string>([startNode.id]);
  const cameFrom = new Map<string, { prev: string; edge: RouteEdge }>();
  const gScore = new Map<string, number>([[startNode.id, 0]]);
  const fScore = new Map<string, number>([[startNode.id, heuristic(startNode.id)]]);

  while (open.size > 0) {
    let current = '';
    let lowest = Infinity;
    for (const id of open) {
      const f = fScore.get(id) ?? Infinity;
      if (f < lowest) {
        lowest = f;
        current = id;
      }
    }

    if (current === goal.id) {
      const pathNodes: RouteNode[] = [goal];
      const pathEdges: RouteEdge[] = [];
      let cur = current;
      while (cameFrom.has(cur)) {
        const prevItem = cameFrom.get(cur)!;
        pathEdges.unshift(prevItem.edge);
        pathNodes.unshift(nodeMap.get(prevItem.prev)!);
        cur = prevItem.prev;
      }

      const totalDistanceMeters = pathEdges.reduce((s, e) => s + e.distanceMeters, 0);
      const estimatedMinutes = Math.max(1, Math.ceil(totalDistanceMeters / CAMPUS_META.walkSpeedMps / 60));
      const coveredCount = pathEdges.filter((e) => e.covered).length;

      const steps: RouteStep[] = [
        {
          index: 0,
          instruction: `Start at ${start.name}`,
          detail: `Exit via ${pathNodes[0].label}.`,
          distanceMeters: 0,
          maneuver: 'start',
        },
      ];

      let prevBearing: number | null = null;
      pathEdges.forEach((e, i) => {
        const a = pathNodes[i];
        const b = pathNodes[i + 1];
        const bearing = bearingDegrees([a.latitude, a.longitude], [b.latitude, b.longitude]);
        const dir = compassDirection(bearing);
        const turn =
          prevBearing === null
            ? { maneuver: 'straight' as const, verb: `Head ${dir}` }
            : turnInfo(prevBearing, bearing);

        steps.push({
          index: i + 1,
          instruction: `${turn.verb} along ${e.pathName}`,
          detail: `${e.covered ? 'Covered walkway' : 'Outdoor paved path'} toward ${b.label}`,
          distanceMeters: e.distanceMeters,
          maneuver: turn.maneuver,
        });
        prevBearing = bearing;
      });

      steps.push({
        index: steps.length,
        instruction: `Arrive at ${end.name}`,
        detail: `${end.openingHours} · Illustrative path (not live GPS)`,
        distanceMeters: 0,
        maneuver: 'arrive',
      });

      return {
        found: true,
        start,
        end,
        nodes: pathNodes,
        coordinates: pathNodes.map((n) => [n.latitude, n.longitude]),
        totalDistanceMeters,
        estimatedMinutes,
        coveredCount,
        steps,
      };
    }

    open.delete(current);
    for (const neighbor of adj.get(current) ?? []) {
      const tentative = (gScore.get(current) ?? Infinity) + neighbor.edge.distanceMeters;
      if (tentative < (gScore.get(neighbor.to) ?? Infinity)) {
        cameFrom.set(neighbor.to, { prev: current, edge: neighbor.edge });
        gScore.set(neighbor.to, tentative);
        fScore.set(neighbor.to, tentative + heuristic(neighbor.to));
        open.add(neighbor.to);
      }
    }
  }

  return {
    found: false,
    start,
    end,
    nodes: [],
    coordinates: [],
    totalDistanceMeters: 0,
    estimatedMinutes: 0,
    coveredCount: 0,
    steps: [],
    error: 'No connected campus walkway found between these two buildings.',
  };
}

export function getNearbyBuildings(
  origin: CampusBuilding,
  all: CampusBuilding[],
  limit = 3
): Array<{ building: CampusBuilding; distanceMeters: number; minutes: number }> {
  return all
    .filter((b) => b.id !== origin.id)
    .map((b) => {
      const distanceMeters = haversineMeters([origin.latitude, origin.longitude], [b.latitude, b.longitude]);
      return {
        building: b,
        distanceMeters,
        minutes: Math.max(1, Math.ceil(distanceMeters / CAMPUS_META.walkSpeedMps / 60)),
      };
    })
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, limit);
}

export function formatDistance(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${Math.round(meters)} m`;
}
