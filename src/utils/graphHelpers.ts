import type { ClusterType, GraphLink, GraphNode, LinkType } from '../types/graph';

/** Adjacency list: node id → (neighbour id → relation type). */
export type AdjacencyList = Map<string, Map<string, LinkType>>;

/** Returns the id of a link endpoint, whether it is still a string or already a node object. */
export const endpointId = (end: string | GraphNode | undefined | null): string =>
  typeof end === 'object' && end !== null ? end.id : String(end ?? '');

/** Stable, order-independent key for an undirected edge. */
export const edgeKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

export const linkKey = (link: GraphLink): string => edgeKey(endpointId(link.source), endpointId(link.target));

/** Builds an undirected adjacency list from the links array. */
export function buildAdjacency(nodes: GraphNode[], links: GraphLink[]): AdjacencyList {
  const adj: AdjacencyList = new Map(nodes.map((n) => [n.id, new Map<string, LinkType>()]));
  for (const link of links) {
    const s = endpointId(link.source);
    const t = endpointId(link.target);
    if (!adj.has(s) || !adj.has(t)) continue;
    adj.get(s)!.set(t, link.type);
    adj.get(t)!.set(s, link.type);
  }
  return adj;
}

/** Degree (number of incident edges) for every node. */
export function computeDegrees(adj: AdjacencyList): Map<string, number> {
  const degrees = new Map<string, number>();
  adj.forEach((neighbours, id) => degrees.set(id, neighbours.size));
  return degrees;
}

/**
 * Dynamic node radius: base size depends on hierarchy level, then grows with the square root of the degree,
 * so well-connected hubs (Mathematics, Competitive Programming, ITB) are proportionally larger.
 */
export function nodeRadius(node: GraphNode, degree: number): number {
  const base = node.kind === 'root' ? 13 : node.kind === 'cluster' ? 7.5 : 3.6;
  const growth = node.kind === 'root' ? 0.8 : node.kind === 'cluster' ? 0.75 : 1.25;
  return base + Math.sqrt(Math.max(degree - 1, 0)) * growth;
}

/** Lookup map id → node. */
export const indexNodes = (nodes: GraphNode[]): Map<string, GraphNode> => new Map(nodes.map((n) => [n.id, n]));

const CLUSTER_ORDER: ClusterType[] = ['education', 'experience', 'honors', 'skills', 'contact'];

/**
 * Creates a fresh, mutable copy of the graph for the force simulation, with seeded radial positions
 * (clusters around the root, leaves around their cluster). Seeding makes the layout settle quickly
 * and consistently instead of exploding from a random start. The root is pinned at the origin.
 */
export function createGraphData(nodes: GraphNode[], links: GraphLink[]): { nodes: GraphNode[]; links: GraphLink[] } {
  const copies = nodes.map((n) => ({ ...n }));
  const angleOf = new Map<ClusterType, number>();
  CLUSTER_ORDER.forEach((c, i) => angleOf.set(c, -Math.PI / 2 + (i * 2 * Math.PI) / CLUSTER_ORDER.length));

  const leavesPerCluster = new Map<ClusterType, number>();
  const leafIndex = new Map<string, number>();
  for (const n of copies) {
    if (n.kind !== 'leaf') continue;
    const count = leavesPerCluster.get(n.cluster) ?? 0;
    leafIndex.set(n.id, count);
    leavesPerCluster.set(n.cluster, count + 1);
  }

  for (const n of copies) {
    if (n.kind === 'root') {
      n.x = 0;
      n.y = 0;
      n.fx = 0;
      n.fy = 0;
      continue;
    }
    const a = angleOf.get(n.cluster) ?? 0;
    if (n.kind === 'cluster') {
      n.x = Math.cos(a) * 110;
      n.y = Math.sin(a) * 110;
    } else {
      const total = leavesPerCluster.get(n.cluster) ?? 1;
      const i = leafIndex.get(n.id) ?? 0;
      const spread = Math.min(Math.PI * 0.9, 0.32 * total);
      const la = a - spread / 2 + (total === 1 ? spread / 2 : (i * spread) / (total - 1));
      const dist = 190 + (i % 2) * 28;
      n.x = Math.cos(la) * dist;
      n.y = Math.sin(la) * dist;
    }
  }

  return { nodes: copies, links: links.map((l) => ({ ...l })) };
}

/** Groups node ids by cluster, preserving the original order. */
export function groupByCluster(nodes: GraphNode[]): Record<ClusterType, GraphNode[]> {
  const groups: Record<ClusterType, GraphNode[]> = {
    root: [],
    education: [],
    experience: [],
    honors: [],
    skills: [],
    contact: [],
  };
  for (const n of nodes) groups[n.cluster].push(n);
  return groups;
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\+/g, 'p') // "c++" → "cpp" so both spellings match
    .trim();

/**
 * Lightweight ranked search across label, short label, subtitle, organisation, and keywords.
 * Returns nodes ordered by relevance.
 */
export function searchNodes(nodes: GraphNode[], query: string, limit = 12): GraphNode[] {
  const q = normalize(query);
  if (!q) return nodes.filter((n) => n.kind !== 'leaf' || n.cluster === 'honors').slice(0, limit);

  const scored: { node: GraphNode; score: number }[] = [];
  for (const node of nodes) {
    const label = normalize(node.label);
    const short = normalize(node.shortLabel ?? '');
    const fields = [node.subtitle, node.organization, node.period, ...(node.keywords ?? [])]
      .filter(Boolean)
      .map((f) => normalize(f as string));

    let score = 0;
    if (label === q || short === q) score = 100;
    else if (label.startsWith(q) || short.startsWith(q)) score = 80;
    else if (label.includes(q) || short.includes(q)) score = 60;
    else if (fields.some((f) => f.startsWith(q))) score = 40;
    else if (fields.some((f) => f.includes(q))) score = 25;
    else {
      // all query tokens appear somewhere
      const haystack = [label, short, ...fields].join(' ');
      const tokens = q.split(/\s+/);
      if (tokens.every((t) => haystack.includes(t))) score = 15;
    }
    if (score > 0) {
      // prefer higher-level nodes slightly
      if (node.kind === 'root') score += 3;
      if (node.kind === 'cluster') score += 2;
      scored.push({ node, score });
    }
  }
  return scored
    .sort((a, b) => b.score - a.score || a.node.label.localeCompare(b.node.label))
    .slice(0, limit)
    .map((s) => s.node);
}
