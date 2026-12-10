import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force';
import type { ClusterType, GraphData, GraphLink, GraphNode, LinkType } from '../types/graph';
import { buildAdjacency, computeDegrees, endpointId, nodeRadius } from './graphHelpers';

/**
 * Shared layout for the Classic CV background graph & BFS loading screen.
 * Built directly from the live Graph Mode node positions (`simData.nodes`),
 * so dragging nodes in Graph Mode automatically updates both the background
 * graph and the BFS loading screen transition.
 */

export interface LayoutNode {
  id: string;
  kind: GraphNode['kind'];
  cluster: ClusterType;
  parentId?: string;
  /** Exact graph-space coordinates from the force simulation (matching Graph Mode 1:1). */
  x: number;
  y: number;
  /** Subtle backdrop dot radius (px). */
  r: number;
  /** Exact Graph Mode node radius (in graph-space units). */
  graphRadius: number;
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
  centerX: number;
  centerY: number;
  spanX: number;
  spanY: number;
}

/**
 * Pre-settles the shared GraphData using the exact same d3-force parameters as GraphCanvas,
 * so Classic CV backdrop, BFS loading screen, and Graph Mode start from identical node coordinates.
 */
export function settleGraphData(data: GraphData): void {
  const degrees = computeDegrees(buildAdjacency(data.nodes, data.links));
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  const clonedLinks = data.links.map((l) => ({
    ...l,
    source: endpointId(l.source),
    target: endpointId(l.target),
  }));

  const sim = forceSimulation<GraphNode>(data.nodes)
    .force(
      'link',
      forceLink<GraphNode, GraphLink>(clonedLinks)
        .id((d) => d.id)
        .distance((l) => {
          if (l.type === 'cross') return 115;
          const src = typeof l.source === 'object' ? l.source : byId.get(String(l.source));
          if (src?.kind === 'root') return 140;
          if (src?.id === 'skills') return 74;
          return 46;
        })
        .strength((l) => (l.type === 'cross' ? 0.06 : 0.65)),
    )
    .force(
      'charge',
      forceManyBody<GraphNode>()
        .strength((n) => (n.kind === 'root' ? -720 : n.kind === 'cluster' ? -340 : -115))
        .distanceMax(460),
    )
    // Wide landscape shaping so the default graph fills widescreen viewports cleanly.
    .force('x', forceX<GraphNode>(0).strength(0.008))
    .force('y', forceY<GraphNode>(0).strength(0.13))
    .force(
      'collide',
      forceCollide<GraphNode>((n) => nodeRadius(n, degrees.get(n.id) ?? 1) + 6).strength(0.9),
    )
    .stop();

  for (let i = 0; i < 260; i++) sim.tick();

  // Guarantee a wide landscape ratio (~2.05:1) on the default layout, then resolve any collisions cleanly.
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of data.nodes) {
    const x = n.x ?? 0;
    const y = n.y ?? 0;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const ratio = Math.max(maxX - minX, 1) / Math.max(maxY - minY, 1);
  if (ratio < 2.05) {
    const stretchX = Math.min(1.55, 2.05 / ratio);
    for (const n of data.nodes) {
      if (n.kind === 'root') continue;
      n.x = (n.x ?? 0) * stretchX;
    }
    const resolveCollide = forceSimulation<GraphNode>(data.nodes)
      .force(
        'collide',
        forceCollide<GraphNode>((n) => nodeRadius(n, degrees.get(n.id) ?? 1) + 6).strength(0.95),
      )
      .stop();
    for (let i = 0; i < 24; i++) resolveCollide.tick();
  }

  // Clear residual velocity so GraphCanvas mounts calmly in the exact settled positions.
  for (const n of data.nodes) {
    n.vx = 0;
    n.vy = 0;
  }
}

/**
 * Captures the exact graph-space coordinates and bounding box of positioned GraphNodes + GraphLinks
 * into a BackdropLayout shared by `InteractiveGraphBackdrop` and `BfsLoadingScreen`.
 */
export function buildBackdropLayout(nodesInput: GraphNode[], linksInput: GraphLink[]): BackdropLayout {
  const degrees = computeDegrees(buildAdjacency(nodesInput, linksInput));

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of nodesInput) {
    const x = n.x ?? 0;
    const y = n.y ?? 0;
    const gr = nodeRadius(n, degrees.get(n.id) ?? 1);
    if (x - gr < minX) minX = x - gr;
    if (x + gr > maxX) maxX = x + gr;
    if (y - gr < minY) minY = y - gr;
    if (y + gr > maxY) maxY = y + gr;
  }
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);

  const idxById = new Map<string, number>();
  const nodes: LayoutNode[] = nodesInput.map((n, idx) => {
    idxById.set(n.id, idx);
    const deg = degrees.get(n.id) ?? 1;
    const graphRadius = nodeRadius(n, deg);
    const r =
      n.kind === 'root'
        ? 4.8
        : n.kind === 'cluster'
          ? 3.8
          : 2.0 + Math.min(2.2, Math.sqrt(Math.max(deg - 1, 0)) * 0.6);
    return {
      id: n.id,
      kind: n.kind,
      cluster: n.cluster,
      parentId: n.parentId,
      x: n.x ?? 0,
      y: n.y ?? 0,
      r,
      graphRadius,
      phase: (idx * 2.39996) % (Math.PI * 2),
    };
  });

  const edges: LayoutEdge[] = [];
  const outgoing: LayoutHop[][] = nodes.map(() => []);
  for (const l of linksInput) {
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

  return { nodes, edges, outgoing, idxById, centerX, centerY, spanX, spanY };
}

/**
 * Exact viewport camera transform shared by `GraphCanvas.fit()` and `projectBackdropNodes()`,
 * guaranteeing 0px shift when transitioning between Loading Screen, Classic CV Backdrop, and Graph Mode.
 */
export function computeViewportFit(
  nodes: GraphNode[],
  degrees: Map<string, number>,
  width: number,
  height: number,
): { centerX: number; centerY: number; fitScale: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    const x = n.x ?? 0;
    const y = n.y ?? 0;
    const gr = nodeRadius(n, degrees.get(n.id) ?? 1);
    if (x - gr < minX) minX = x - gr;
    if (x + gr > maxX) maxX = x + gr;
    if (y - gr < minY) minY = y - gr;
    if (y + gr > maxY) maxY = y + gr;
  }
  const centerX = Number.isFinite(minX) ? (minX + maxX) / 2 : 0;
  const centerY = Number.isFinite(minY) ? (minY + maxY) / 2 : 0;
  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);

  const padding = width < 768 ? 48 : 64;
  const usableW = Math.max(width - padding * 2, 160);
  const usableH = Math.max(height - padding * 2, 160);
  const fitScale = Math.min(usableW / spanX, usableH / spanY);
  return { centerX, centerY, fitScale };
}

/**
 * Projects graph-space nodes onto the viewport using the exact same aspect-preserving
 * transform as `GraphCanvas.fit()`.
 */
export function projectBackdropNodes(
  layout: BackdropLayout,
  width: number,
  height: number,
): { xs: Float64Array; ys: Float64Array; fitScale: number } {
  const padding = width < 768 ? 48 : 64;
  const usableW = Math.max(width - padding * 2, 160);
  const usableH = Math.max(height - padding * 2, 160);
  const fitScale = Math.min(usableW / layout.spanX, usableH / layout.spanY);

  const cx = width / 2;
  const cy = height / 2;
  const n = layout.nodes.length;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = cx + (layout.nodes[i].x - layout.centerX) * fitScale;
    ys[i] = cy + (layout.nodes[i].y - layout.centerY) * fitScale;
  }
  return { xs, ys, fitScale };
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
  light: { orange: '234, 88, 12', neutral: '24, 24, 27', bg: '213, 216, 223' },
} as const;
