import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force';
import { graphLinks } from '../data/graphLinks';
import { graphNodes } from '../data/graphNodes';
import type { GraphLink, GraphNode, LinkType } from '../types/graph';
import { buildAdjacency, computeDegrees, createGraphData, endpointId } from './graphHelpers';

/**
 * Shared layout for the Classic CV background graph.
 * Both the animated background (InteractiveGraphBackdrop) and the BFS loading screen use this,
 * so the loader's mini graph can zoom out and land exactly on top of the background graph.
 */

export interface LayoutNode {
  id: string;
  kind: GraphNode['kind'];
  /** Normalised position in [0, 1]. */
  nx: number;
  ny: number;
  r: number;
  phase: number;
}

export interface LayoutEdge {
  sourceIdx: number;
  targetIdx: number;
  sourceId: string;
  targetId: string;
  type: LinkType;
}

export interface LayoutHop {
  neighborIdx: number;
  edgeIdx: number;
  /** 1 if travelling source -> target, -1 if target -> source. */
  dir: 1 | -1;
}

export interface BackdropLayout {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  outgoing: LayoutHop[][];
  idxById: Map<string, number>;
}

let cached: BackdropLayout | null = null;

/** Deterministic force-directed layout, computed once and cached. */
export function getBackdropLayout(): BackdropLayout {
  if (cached) return cached;

  const degrees = computeDegrees(buildAdjacency(graphNodes, graphLinks));
  const { nodes: simNodes, links: simLinks } = createGraphData(graphNodes, graphLinks);
  const byId = new Map(simNodes.map((n) => [n.id, n]));

  const sim = forceSimulation<GraphNode>(simNodes)
    .force(
      'link',
      forceLink<GraphNode, GraphLink>(simLinks)
        .id((d) => d.id)
        .distance((l) => {
          if (l.type === 'cross') return 165;
          const src = typeof l.source === 'object' ? l.source : byId.get(String(l.source));
          return src?.kind === 'root' ? 150 : 88;
        })
        .strength((l) => (l.type === 'cross' ? 0.08 : 0.6)),
    )
    .force(
      'charge',
      forceManyBody<GraphNode>()
        .strength((n) => (n.kind === 'root' ? -920 : n.kind === 'cluster' ? -480 : -240))
        .distanceMax(680),
    )
    .force('x', forceX<GraphNode>(0).strength(0.045))
    .force('y', forceY<GraphNode>(0).strength(0.068))
    .force(
      'collide',
      forceCollide<GraphNode>((n) => (n.kind === 'root' ? 34 : n.kind === 'cluster' ? 26 : 18)).strength(0.95),
    )
    .stop();

  for (let i = 0; i < 260; i++) sim.tick();

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of simNodes) {
    const x = n.x ?? 0;
    const y = n.y ?? 0;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);

  const idxById = new Map<string, number>();
  const nodes: LayoutNode[] = simNodes.map((n, idx) => {
    idxById.set(n.id, idx);
    const deg = degrees.get(n.id) ?? 1;
    const r =
      n.kind === 'root'
        ? 4.8
        : n.kind === 'cluster'
          ? 3.8
          : 2.2 + Math.min(2.2, Math.sqrt(Math.max(deg - 1, 0)) * 0.65);
    return {
      id: n.id,
      kind: n.kind,
      nx: ((n.x ?? 0) - minX) / spanX,
      ny: ((n.y ?? 0) - minY) / spanY,
      r,
      phase: (idx * 2.39996) % (Math.PI * 2),
    };
  });

  const edges: LayoutEdge[] = [];
  const outgoing: LayoutHop[][] = nodes.map(() => []);
  for (const l of simLinks) {
    const sId = endpointId(l.source);
    const tId = endpointId(l.target);
    const sIdx = idxById.get(sId);
    const tIdx = idxById.get(tId);
    if (sIdx === undefined || tIdx === undefined) continue;
    const edgeIdx = edges.length;
    edges.push({ sourceIdx: sIdx, targetIdx: tIdx, sourceId: sId, targetId: tId, type: l.type });
    outgoing[sIdx].push({ neighborIdx: tIdx, edgeIdx, dir: 1 });
    outgoing[tIdx].push({ neighborIdx: sIdx, edgeIdx, dir: -1 });
  }

  cached = { nodes, edges, outgoing, idxById };
  return cached;
}

/** Projects the normalised layout onto a viewport of the given size (screen pixels). */
export function projectBackdropNodes(
  layout: BackdropLayout,
  width: number,
  height: number,
): { xs: Float64Array; ys: Float64Array } {
  const padX = Math.max(36, Math.min(76, width * 0.048));
  const padTop = 74;
  const padBottom = 44;
  const usableW = Math.max(width - padX * 2, 200);
  const usableH = Math.max(height - padTop - padBottom, 200);

  const n = layout.nodes.length;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = padX + layout.nodes[i].nx * usableW;
    ys[i] = padTop + layout.nodes[i].ny * usableH;
  }
  return { xs, ys };
}

/** Gentle "breathing" offset applied to every background vertex (shared so both layers stay in sync). */
export function wobbleX(phase: number, timeSec: number): number {
  return Math.sin(timeSec * 0.45 + phase) * 3.5;
}

export function wobbleY(phase: number, timeSec: number): number {
  return Math.cos(timeSec * 0.38 + phase * 1.3) * 3.5;
}

/** Base background styling, shared so the loader can interpolate into the exact same look. */
export const BACKDROP_STYLE = {
  dark: { hierEdge: 0.065, crossEdge: 0.08, node: 0.11, hubRing: 0.1 },
  light: { hierEdge: 0.075, crossEdge: 0.095, node: 0.13, hubRing: 0.12 },
} as const;

export const BACKDROP_RGB = {
  dark: { orange: '249, 115, 22', neutral: '244, 244, 245', bg: '9, 10, 14' },
  light: { orange: '234, 88, 12', neutral: '24, 24, 27', bg: '228, 230, 235' },
} as const;
