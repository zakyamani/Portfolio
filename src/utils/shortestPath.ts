import type { AdjacencyList } from './graphHelpers';

export interface ShortestPathOptions {
  /**
   * Node ids that may be used as endpoints but never as intermediate stops.
   * Used to skip the Root/Cluster hubs so the path tells a real "journey" through
   * cross-category relationships instead of always going via a category node.
   */
  blockedIntermediates?: Set<string>;
}

/**
 * Breadth-First Search on an unweighted, undirected graph.
 * Returns the list of node ids from `from` to `to` (inclusive), or `null` if unreachable.
 *
 * Complexity: O(V + E).
 */
export function shortestPath(
  adj: AdjacencyList,
  from: string,
  to: string,
  options: ShortestPathOptions = {},
): string[] | null {
  if (!adj.has(from) || !adj.has(to)) return null;
  if (from === to) return [from];

  const blocked = options.blockedIntermediates ?? new Set<string>();
  const parent = new Map<string, string | null>([[from, null]]);
  const queue: string[] = [from];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    // A blocked node may start the search, but we never expand *through* it.
    if (current !== from && blocked.has(current)) continue;

    // Deterministic order → stable results between runs.
    const neighbours = [...(adj.get(current)?.keys() ?? [])].sort();
    for (const next of neighbours) {
      if (parent.has(next)) continue;
      parent.set(next, current);
      if (next === to) return reconstruct(parent, to);
      queue.push(next);
    }
  }
  return null;
}

function reconstruct(parent: Map<string, string | null>, to: string): string[] {
  const path: string[] = [];
  let cur: string | null | undefined = to;
  while (cur != null) {
    path.push(cur);
    cur = parent.get(cur);
  }
  return path.reverse();
}

/**
 * Finds the shortest path, preferring routes that avoid hubs.
 * Falls back to an unrestricted BFS if no such route exists.
 */
export function findJourney(
  adj: AdjacencyList,
  from: string,
  to: string,
  hubs: Set<string>,
  avoidHubs: boolean,
): { path: string[] | null; usedFallback: boolean } {
  if (avoidHubs) {
    const strict = shortestPath(adj, from, to, { blockedIntermediates: hubs });
    if (strict) return { path: strict, usedFallback: false };
    return { path: shortestPath(adj, from, to), usedFallback: true };
  }
  return { path: shortestPath(adj, from, to), usedFallback: false };
}
