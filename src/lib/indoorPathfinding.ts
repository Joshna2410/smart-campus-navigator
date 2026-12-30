import {
  FloorNumber,
  INDOOR_EDGES,
  INDOOR_NODES,
  IndoorEdge,
  IndoorHotspot,
  IndoorNode,
} from '../data/academicBlockFloorPlans';

export interface IndoorFloorSegment {
  floor: FloorNumber;
  points: Array<{ x: number; y: number; label: string }>;
}

export interface IndoorRouteStep {
  index: number;
  floor: FloorNumber;
  kind: 'start' | 'corridor' | 'lift' | 'stairs' | 'arrive';
  instruction: string;
  detail: string;
  targetFloor?: FloorNumber;
}

export interface IndoorRouteResult {
  found: boolean;
  start: IndoorHotspot;
  end: IndoorHotspot;
  nodes: IndoorNode[];
  floorSegments: IndoorFloorSegment[];
  steps: IndoorRouteStep[];
  usesVertical: boolean;
  accessibleLiftOnly: boolean;
  error?: string;
}

export function computeIndoorRoute(
  start: IndoorHotspot,
  end: IndoorHotspot,
  options?: { liftOnly?: boolean }
): IndoorRouteResult {
  const liftOnly = Boolean(options?.liftOnly);

  if (start.id === end.id) {
    return {
      found: false,
      start,
      end,
      nodes: [],
      floorSegments: [],
      steps: [],
      usesVertical: false,
      accessibleLiftOnly: liftOnly,
      error: 'Please select two different indoor rooms to compute a route.',
    };
  }

  const nodeMap = new Map(INDOOR_NODES.map((n) => [n.id, n]));
  const startNode = nodeMap.get(start.corridorNodeId);
  const goalNode = nodeMap.get(end.corridorNodeId);
  if (!startNode || !goalNode) {
    return {
      found: false,
      start,
      end,
      nodes: [],
      floorSegments: [],
      steps: [],
      usesVertical: false,
      accessibleLiftOnly: liftOnly,
      error: 'Indoor corridor node is missing for one of the selected rooms.',
    };
  }

  const adj = new Map<string, Array<{ to: string; edge: IndoorEdge }>>();
  for (const n of INDOOR_NODES) adj.set(n.id, []);
  for (const e of INDOOR_EDGES) {
    if (liftOnly && e.kind === 'stairs') continue;
    adj.get(e.from)?.push({ to: e.to, edge: e });
    adj.get(e.to)?.push({ to: e.from, edge: e });
  }

  // Dijkstra shortest path over connected indoor corridor & vertical nodes
  const dist = new Map<string, number>([[startNode.id, 0]]);
  const prev = new Map<string, { nodeId: string; edge: IndoorEdge }>();
  const unvisited = new Set<string>(INDOOR_NODES.map((n) => n.id));

  while (unvisited.size > 0) {
    let cur = '';
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        cur = id;
      }
    }
    if (!cur || best === Infinity) break;
    unvisited.delete(cur);
    if (cur === goalNode.id) break;

    for (const nb of adj.get(cur) ?? []) {
      if (!unvisited.has(nb.to)) continue;
      const alt = best + nb.edge.cost;
      if (alt < (dist.get(nb.to) ?? Infinity)) {
        dist.set(nb.to, alt);
        prev.set(nb.to, { nodeId: cur, edge: nb.edge });
      }
    }
  }

  if (startNode.id !== goalNode.id && !prev.has(goalNode.id)) {
    return {
      found: false,
      start,
      end,
      nodes: [],
      floorSegments: [],
      steps: [],
      usesVertical: false,
      accessibleLiftOnly: liftOnly,
      error: 'No connected indoor route found between these rooms.',
    };
  }

  const pathNodes: IndoorNode[] = [goalNode];
  const pathEdges: IndoorEdge[] = [];
  let cursor = goalNode.id;
  while (prev.has(cursor)) {
    const p = prev.get(cursor)!;
    pathEdges.unshift(p.edge);
    pathNodes.unshift(nodeMap.get(p.nodeId)!);
    cursor = p.nodeId;
  }

  // Build per-floor polyline segments (including room start & end pins)
  const floorSegments: IndoorFloorSegment[] = [];
  const pushPoint = (floor: FloorNumber, x: number, y: number, label: string) => {
    const last = floorSegments[floorSegments.length - 1];
    if (last && last.floor === floor) {
      const lastPt = last.points[last.points.length - 1];
      if (!lastPt || lastPt.x !== x || lastPt.y !== y) {
        last.points.push({ x, y, label });
      }
    } else {
      floorSegments.push({ floor, points: [{ x, y, label }] });
    }
  };

  pushPoint(start.floor, start.x, start.y, `${start.code} ${start.name}`);
  for (const n of pathNodes) {
    pushPoint(n.floor, n.x, n.y, n.label);
  }
  pushPoint(end.floor, end.x, end.y, `${end.code} ${end.name}`);

  // Build human-readable steps (collapsing consecutive lift/stair hops)
  const steps: IndoorRouteStep[] = [
    {
      index: 0,
      floor: start.floor,
      kind: 'start',
      instruction: `Start at ${start.code} — ${start.name}`,
      detail: `Floor ${start.floor} · ${start.wing}`,
    },
  ];

  let usesVertical = false;
  let i = 0;
  while (i < pathEdges.length) {
    const e = pathEdges[i];
    if (e.kind === 'lift' || e.kind === 'stairs') {
      usesVertical = true;
      const fromFloor = pathNodes[i].floor;
      let j = i;
      while (j + 1 < pathEdges.length && pathEdges[j + 1].kind === e.kind) {
        j++;
      }
      const toFloor = pathNodes[j + 1].floor;
      steps.push({
        index: steps.length,
        floor: fromFloor,
        kind: e.kind,
        instruction:
          e.kind === 'lift'
            ? `Take Teja Block Lift from Floor ${fromFloor} to Floor ${toFloor}`
            : `Take ${pathNodes[i].label} from Floor ${fromFloor} to Floor ${toFloor}`,
        detail:
          e.kind === 'lift'
            ? 'Accessible vertical route shown on all 4 floor-plan boards'
            : 'Staircase drawn on First & Second Floor boards',
        targetFloor: toFloor,
      });
      i = j + 1;
    } else {
      const targetNode = pathNodes[i + 1];
      steps.push({
        index: steps.length,
        floor: targetNode.floor,
        kind: 'corridor',
        instruction: `Walk along ${e.label}`,
        detail: `Floor ${targetNode.floor} toward ${targetNode.label}`,
      });
      i++;
    }
  }

  steps.push({
    index: steps.length,
    floor: end.floor,
    kind: 'arrive',
    instruction: `Arrive at ${end.code} — ${end.name}`,
    detail: `Floor ${end.floor} · ${end.wing} (approximate room pin on board photo)`,
  });

  return {
    found: true,
    start,
    end,
    nodes: pathNodes,
    floorSegments,
    steps,
    usesVertical,
    accessibleLiftOnly: liftOnly,
  };
}
