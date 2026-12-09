import { useCallback, useMemo, useState } from 'react';
import { edgeKey, type AdjacencyList } from '../utils/graphHelpers';

export type FocusMode = 'hover' | 'path' | 'selected';

export interface GraphFocus {
  mode: FocusMode;
  /** Node ids that stay fully visible. */
  nodes: Set<string>;
  /** Edge keys (see `edgeKey`) that are highlighted. */
  edges: Set<string>;
  /** The node the focus originates from (hovered/selected), if any. */
  originId: string | null;
}

/**
 * Centralised interaction state for the graph:
 *  - hovered node → neighbour highlighting (everything else dims)
 *  - selected node → opens the detail drawer, subtle neighbour highlight
 *  - shortest path → highlights the BFS route
 * Priority: hover > path > selected.
 */
export function useGraphInteraction(adj: AdjacencyList) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [path, setPath] = useState<string[] | null>(null);

  const pathEdges = useMemo(() => {
    const edges = new Set<string>();
    if (path) for (let i = 0; i + 1 < path.length; i++) edges.add(edgeKey(path[i], path[i + 1]));
    return edges;
  }, [path]);

  const neighbourhood = useCallback(
    (id: string) => {
      const nodes = new Set<string>([id]);
      const edges = new Set<string>();
      adj.get(id)?.forEach((_, nb) => {
        nodes.add(nb);
        edges.add(edgeKey(id, nb));
      });
      return { nodes, edges };
    },
    [adj],
  );

  const focus = useMemo<GraphFocus | null>(() => {
    if (hoveredId) return { mode: 'hover', originId: hoveredId, ...neighbourhood(hoveredId) };
    if (path && path.length) return { mode: 'path', originId: null, nodes: new Set(path), edges: pathEdges };
    if (selectedId) return { mode: 'selected', originId: selectedId, ...neighbourhood(selectedId) };
    return null;
  }, [hoveredId, path, pathEdges, selectedId, neighbourhood]);

  const clearPath = useCallback(() => setPath(null), []);

  return {
    hoveredId,
    setHoveredId,
    selectedId,
    setSelectedId,
    path,
    setPath,
    clearPath,
    pathEdges,
    focus,
  };
}
