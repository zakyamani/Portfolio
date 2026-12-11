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

const CLUSTER_SEEDS: Record<Exclude<ClusterType, 'root'>, { x: number; y: number; angle: number }> = {
  experience: { x: -260, y: -55, angle: Math.PI * 0.92 },
  education: { x: -245, y: 65, angle: -Math.PI * 0.88 },
  honors: { x: -30, y: -105, angle: -Math.PI * 0.55 },
  projects: { x: 165, y: -95, angle: -Math.PI * 0.28 },
  contact: { x: 0, y: 95, angle: Math.PI * 0.5 },
  skills: { x: 280, y: 0, angle: 0 },
};

/** Seeds wide landscape initial positions onto a mutable array of GraphNodes (supporting nested branches). */
export function seedLandscapePositions(nodes: GraphNode[]): void {
  const byId = new Map(nodes.map((n) => [n.id, n]));

  // 1) Position root and cluster hubs first
  for (const n of nodes) {
    if (n.kind === 'root') {
      n.x = 0;
      n.y = 0;
      n.fx = 0;
      n.fy = 0;
      continue;
    }
    n.fx = undefined;
    n.fy = undefined;
    if (n.kind === 'cluster') {
      const seed = CLUSTER_SEEDS[n.cluster as Exclude<ClusterType, 'root'>];
      n.x = seed.x;
      n.y = seed.y;
    }
  }

  // 2) Position direct children of clusters (including the 5 Tech Stack category branches)
  const directByCluster = new Map<ClusterType, GraphNode[]>();
  const nestedByParent = new Map<string, GraphNode[]>();
  for (const n of nodes) {
    if (n.kind !== 'leaf') continue;
    if (n.parentId && n.parentId !== n.cluster) {
      const list = nestedByParent.get(n.parentId) ?? [];
      list.push(n);
      nestedByParent.set(n.parentId, list);
    } else {
      const list = directByCluster.get(n.cluster) ?? [];
      list.push(n);
      directByCluster.set(n.cluster, list);
    }
  }

  directByCluster.forEach((children, cluster) => {
    const seed = CLUSTER_SEEDS[cluster as Exclude<ClusterType, 'root'>];
    const total = children.length;
    const spread = Math.min(Math.PI * 0.92, 0.34 * total);
    children.forEach((n, i) => {
      const la = seed.angle - spread / 2 + (total === 1 ? spread / 2 : (i * spread) / (total - 1));
      const isBranchHub = nestedByParent.has(n.id);
      const dist = isBranchHub ? 92 : 100 + (i % 3) * 26;
      n.x = seed.x + Math.cos(la) * dist * (isBranchHub ? 1.25 : 1.55);
      n.y = seed.y + Math.sin(la) * dist * (isBranchHub ? 0.95 : 0.68);
    });
  });

  // 3) Position nested leaves fanning outward from their parent category node
  nestedByParent.forEach((children, parentId) => {
    const parent = byId.get(parentId);
    const px = parent?.x ?? 280;
    const py = parent?.y ?? 0;
    const clusterSeed = parent ? CLUSTER_SEEDS[parent.cluster as Exclude<ClusterType, 'root'>] : CLUSTER_SEEDS.skills;
    const baseAngle = Math.atan2(py - clusterSeed.y, px - clusterSeed.x);
    const total = children.length;
    const spread = Math.min(Math.PI * 0.8, 0.32 * total);
    children.forEach((n, i) => {
      const la = baseAngle - spread / 2 + (total === 1 ? spread / 2 : (i * spread) / (total - 1));
      const dist = 62 + (i % 2) * 18;
      n.x = px + Math.cos(la) * dist * 1.25;
      n.y = py + Math.sin(la) * dist * 0.85;
    });
  });
}

/**
 * Creates a fresh, mutable copy of the graph for the force simulation, with seeded landscape positions
 * (clusters fanned horizontally around the root, leaves around their cluster). Seeding makes the default
 * layout settle into a clean wide landscape ratio while still allowing users to freely drag nodes.
 */
export function createGraphData(nodes: GraphNode[], links: GraphLink[]): { nodes: GraphNode[]; links: GraphLink[] } {
  const copies = nodes.map((n) => ({ ...n }));
  seedLandscapePositions(copies);
  return { nodes: copies, links: links.map((l) => ({ ...l })) };
}

/** Groups node ids by cluster, preserving the original order. */
export function groupByCluster(nodes: GraphNode[]): Record<ClusterType, GraphNode[]> {
  const groups: Record<ClusterType, GraphNode[]> = {
    root: [],
    education: [],
    experience: [],
    projects: [],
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
