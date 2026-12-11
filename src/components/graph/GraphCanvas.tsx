import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import ForceGraph2D, { type ForceGraphMethods, type LinkObject, type NodeObject } from 'react-force-graph-2d';
import { forceCollide, forceX, forceY } from 'd3-force';
import type { ClusterFilter, GraphData, GraphLink, GraphNode, ThemeMode } from '../../types/graph';
import type { GraphFocus } from '../../hooks/useGraphInteraction';
import { ACCENT_THEMES, type AccentTheme } from '../../data/accentThemes';
import { canvasPalette, clusterMeta, getNodeColor } from '../../data/profileMeta';
import { endpointId, linkKey, nodeRadius } from '../../utils/graphHelpers';
import { computeViewportFit } from '../../utils/backdropLayout';

export interface GraphCanvasHandle {
  /** Animate the camera to a node. */
  focusNode: (id: string) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  /** Re-run the physics layout and fit the camera to the visible nodes. */
  reset: () => void;
  /** Fit the camera to the visible nodes. */
  fit: () => void;
}

interface GraphCanvasProps {
  data: GraphData;
  width: number;
  height: number;
  theme: ThemeMode;
  accent: AccentTheme;
  degrees: Map<string, number>;
  focus: GraphFocus | null;
  selectedId: string | null;
  path: string[] | null;
  pathEdges: Set<string>;
  filter: ClusterFilter;
  reducedMotion: boolean;
  isMobile: boolean;
  /** Disable global keyboard shortcuts (e.g. when a modal is open). */
  keyboardEnabled: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
  onLayoutChange?: () => void;
  ref?: Ref<GraphCanvasHandle>;
}

type FGNode = NodeObject<GraphNode>;
type FGLink = LinkObject<GraphNode, GraphLink>;
type FGMethods = ForceGraphMethods<FGNode, FGLink>;

const DRAWER_WIDTH = 420;

/** Converts `#rrggbb` to `rgba(r,g,b,a)`. */
function withAlpha(hex: string, alpha: number): string {
  const v = hex.replace('#', '');
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Main graph visualisation: wraps `react-force-graph-2d` with a custom HTML5 canvas renderer
 * (glowing nodes, halo labels, neighbour dimming, animated shortest-path particles).
 */
export default function GraphCanvas({
  data,
  width,
  height,
  theme,
  accent,
  degrees,
  focus,
  selectedId,
  path,
  pathEdges,
  filter,
  reducedMotion,
  isMobile,
  keyboardEnabled,
  onHover,
  onSelect,
  onLayoutChange,
  ref,
}: GraphCanvasProps) {
  const fgRef = useRef<FGMethods | undefined>(undefined);
  const avatarRef = useRef<HTMLImageElement | null>(null);
  const userMovedCamera = useRef(false);
  const initialFitDone = useRef(false);
  // Keep physics dormant on mount (0px shift during loading transition), then wake it up live on first node drag or reset.
  const [physicsActive, setPhysicsActive] = useState(false);
  const physicsActiveRef = useRef(false);

  const palette = canvasPalette[theme];
  const duration = reducedMotion ? 0 : 750;
  const pathNodes = useMemo(() => new Set(path ?? []), [path]);
  const pathIndex = useMemo(() => new Map((path ?? []).map((id, i) => [id, i + 1])), [path]);
  const nodeById = useMemo(() => new Map(data.nodes.map((n) => [n.id, n])), [data]);

  // Leaf labels revealed by clicking a node:
  // - the clicked node itself
  // - its direct hierarchy children (parent clicked)
  // - its cross-category connections (cross-linked node clicked)
  const selectedRevealedLabels = useMemo(() => {
    const revealed = new Set<string>();
    if (!selectedId) return revealed;
    revealed.add(selectedId);
    for (const l of data.links) {
      const s = endpointId(l.source);
      const t = endpointId(l.target);
      if (l.type === 'hierarchy') {
        if (s === selectedId) revealed.add(t);
      } else {
        if (s === selectedId) revealed.add(t);
        else if (t === selectedId) revealed.add(s);
      }
    }
    return revealed;
  }, [selectedId, data.links]);

  const radiusOf = useCallback((n: GraphNode) => nodeRadius(n, degrees.get(n.id) ?? 1), [degrees]);

  const isVisible = useCallback(
    (n: GraphNode) => filter === 'all' || n.kind === 'root' || n.cluster === filter,
    [filter],
  );

  const accentCanvas = ACCENT_THEMES[accent].canvas[theme];

  // ── Load profile picture for the root node (matches Main Page hero) ───
  useEffect(() => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}profile-picture.png`;
    img.onload = () => {
      avatarRef.current = img;
    };
  }, []);

  // ── Physics configuration ────────────────────────────────────────────
  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;

    const linkForce = fg.d3Force('link');
    linkForce
      ?.distance((l: GraphLink) => {
        if (l.type === 'cross') return 115;
        const src = nodeById.get(endpointId(l.source));
        if (src?.kind === 'root') return 140;
        if (src?.id === 'skills') return 74;
        return 46;
      })
      .strength((l: GraphLink) => (l.type === 'cross' ? 0.06 : 0.65));

    fg.d3Force('charge')
      ?.strength((n: GraphNode) => (n.kind === 'root' ? -720 : n.kind === 'cluster' ? -340 : -115))
      .distanceMax(460);

    // Root is pinned at the origin, so the default centering force is not needed.
    fg.d3Force('center', null);
    // Wide landscape shaping matching settleGraphData so waking physics on drag stays in equilibrium.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fg.d3Force('x', forceX<GraphNode>(0).strength(0.008) as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fg.d3Force('y', forceY<GraphNode>(0).strength(0.13) as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fg.d3Force('collide', forceCollide<GraphNode>((n) => radiusOf(n) + 6).strength(0.9) as any);
  }, [radiusOf, nodeById]);

  // ── Camera helpers ───────────────────────────────────────────────────
  const fit = useCallback(
    (ms = duration) => {
      const fg = fgRef.current;
      if (!fg) return;
      const visible = data.nodes.filter((n) => isVisible(n));
      const { centerX, centerY, fitScale } = computeViewportFit(visible, degrees, width, height);
      fg.centerAt(centerX, centerY, ms);
      fg.zoom(fitScale, ms);
    },
    [data.nodes, degrees, width, height, duration, isVisible],
  );

  const focusNode = useCallback(
    (id: string, attempt = 0) => {
      const fg = fgRef.current;
      const node = nodeById.get(id);
      if (!fg || !node) return;
      if (node.x === undefined || node.y === undefined) {
        // Simulation has not positioned the node yet (e.g. right after mount) — retry shortly.
        if (attempt < 20) window.setTimeout(() => focusNode(id, attempt + 1), 100);
        return;
      }
      userMovedCamera.current = true;
      const targetZoom = node.kind === 'root' ? 1.6 : node.kind === 'cluster' ? 2.1 : 2.8;
      const k = Math.max(targetZoom, Math.min(fg.zoom(), 4));
      // Focusing always opens the detail drawer, so offset the camera to keep the node visible
      // beside the side panel (desktop) or above the bottom sheet (mobile).
      const dx = isMobile ? 0 : DRAWER_WIDTH / 2;
      const dy = isMobile ? height * 0.22 : 0;
      fg.centerAt(node.x + dx / k, node.y + dy / k, duration);
      fg.zoom(k, duration);
    },
    [nodeById, isMobile, height, duration],
  );

  const reset = useCallback(() => {
    const fg = fgRef.current;
    if (!fg) return;
    for (const n of data.nodes) {
      if (n.kind === 'root') {
        n.fx = 0;
        n.fy = 0;
        continue;
      }
      n.fx = undefined;
      n.fy = undefined;
    }
    physicsActiveRef.current = true;
    setPhysicsActive(true);
    userMovedCamera.current = false;
    window.requestAnimationFrame(() => fgRef.current?.d3ReheatSimulation());
    window.setTimeout(() => fit(reducedMotion ? 0 : 750), reducedMotion ? 0 : 350);
  }, [data, fit, reducedMotion]);

  useImperativeHandle(
    ref,
    () => ({
      focusNode: (id: string) => focusNode(id),
      zoomIn: () => fgRef.current?.zoom(Math.min((fgRef.current?.zoom() ?? 1) * 1.4, 8), reducedMotion ? 0 : 300),
      zoomOut: () =>
        fgRef.current?.zoom(Math.max((fgRef.current?.zoom() ?? 1) / 1.4, 0.2), reducedMotion ? 0 : 300),
      reset,
      fit: () => fit(),
    }),
    [focusNode, reset, fit, reducedMotion],
  );

  // Instant initial camera fit right behind the opaque BFS loading screen so zoom-out lands 1:1.
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      if (!userMovedCamera.current) fit(0);
    });
    const t = window.setTimeout(() => {
      if (!userMovedCamera.current) fit(0);
    }, 60);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any, react-hooks/exhaustive-deps
  }, []);

  // Re-fit whenever the cluster filter changes.
  const firstFilter = useRef(true);
  useEffect(() => {
    if (firstFilter.current) {
      firstFilter.current = false;
      return;
    }
    const t = window.setTimeout(() => fit(), 50);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  // Fit to the whole path when a new path is found.
  useEffect(() => {
    if (!path || path.length === 0) return;
    const fg = fgRef.current;
    if (!fg) return;
    userMovedCamera.current = true;
    fg.zoomToFit(duration, isMobile ? 56 : 160, (n) => pathNodes.has((n as GraphNode).id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  // ── Keyboard navigation: arrows pan, +/- zoom, 0 fits ────────────────
  useEffect(() => {
    if (!keyboardEnabled) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const fg = fgRef.current;
      if (!fg) return;
      const k = fg.zoom();
      const step = 90 / k;
      const c = fg.centerAt();
      const pans: Record<string, [number, number]> = {
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
      };
      if (pans[e.key]) {
        e.preventDefault();
        userMovedCamera.current = true;
        fg.centerAt(c.x + pans[e.key][0], c.y + pans[e.key][1], reducedMotion ? 0 : 200);
      } else if (e.key === '+' || e.key === '=') {
        fg.zoom(Math.min(k * 1.3, 8), reducedMotion ? 0 : 200);
      } else if (e.key === '-' || e.key === '_') {
        fg.zoom(Math.max(k / 1.3, 0.2), reducedMotion ? 0 : 200);
      } else if (e.key === '0') {
        fit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyboardEnabled, fit, reducedMotion]);

  // ── Rendering ────────────────────────────────────────────────────────
  const drawNode = useCallback(
    (n: GraphNode, ctx: CanvasRenderingContext2D, scale: number) => {
      if (n.x === undefined || n.y === undefined) return;
      const { x, y } = n;
      const r = radiusOf(n);
      const color = getNodeColor(n, theme, accentCanvas.hex);
      const inFocus = !focus || focus.nodes.has(n.id);
      const isOrigin = focus?.originId === n.id;
      const isSelected = selectedId === n.id;
      const inPath = pathNodes.has(n.id);
      const dark = theme === 'dark';

      ctx.save();
      ctx.globalAlpha = inFocus ? 1 : 0.13;

      // Soft glow halo
      if (inFocus) {
        const glowR = r * (isOrigin || isSelected || inPath ? 3 : n.kind === 'leaf' ? 2.1 : 2.4);
        const grad = ctx.createRadialGradient(x, y, r * 0.5, x, y, glowR);
        grad.addColorStop(0, withAlpha(color, dark ? 0.42 : 0.2));
        grad.addColorStop(1, withAlpha(color, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Node body
      if (n.kind === 'root') {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = dark ? '#12141c' : '#eef0f4';
        ctx.fill();
        const avatar = avatarRef.current;
        if (avatar && avatar.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, r * 0.94, 0, Math.PI * 2);
          ctx.clip();
          // Cover-fit centered on face (50% X, 26% Y) matching the Main Page hero photo
          const side = Math.min(avatar.naturalWidth, avatar.naturalHeight);
          const sx = (avatar.naturalWidth - side) * 0.5;
          const sy = (avatar.naturalHeight - side) * 0.26;
          const d = r * 1.92;
          ctx.drawImage(avatar, sx, sy, side, side, x - d / 2, y - d / 2, d, d);
          ctx.restore();
        }
        ctx.lineWidth = Math.max(1.8, 2.2 / scale);
        ctx.strokeStyle = color;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        if (n.kind === 'cluster') {
          // Inner "hollow" dot to distinguish category hubs
          ctx.beginPath();
          ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = palette.background;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x, y, r + 2.2, 0, Math.PI * 2);
          ctx.strokeStyle = withAlpha(color, 0.45);
          ctx.lineWidth = 1 / scale + 0.4;
          ctx.stroke();
        }
      }

      // Selection ring (pulsing unless reduced motion)
      if (isSelected) {
        const pulse = reducedMotion ? 0 : (Math.sin(performance.now() / 380) + 1) * 1.2;
        ctx.beginPath();
        ctx.arc(x, y, r + 3.5 + pulse, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6 / scale + 0.3;
        ctx.stroke();
      }

      // Path ring + step badge
      if (inPath) {
        ctx.beginPath();
        ctx.arc(x, y, r + 2.4, 0, Math.PI * 2);
        ctx.strokeStyle = palette.label;
        ctx.lineWidth = 1.4 / scale + 0.2;
        ctx.stroke();

        const step = pathIndex.get(n.id)!;
        const bs = 9 / scale; // badge radius in px
        const bx = x + r * 0.75 + bs * 0.6;
        const by = y - r * 0.75 - bs * 0.6;
        ctx.beginPath();
        ctx.arc(bx, by, bs, 0, Math.PI * 2);
        ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
        ctx.fill();
        ctx.fillStyle = dark ? '#0f172a' : '#f8fafc';
        ctx.font = `700 ${11 / scale}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(step), bx, by + 0.5 / scale);
      }

      // Label: Root & its direct cluster children are always visible; deeper child labels
      // only appear when their parent or a cross-category connection is clicked (or on an active path).
      const showLabel = n.kind !== 'leaf' || inPath || selectedRevealedLabels.has(n.id);

      if (showLabel) {
        const px = n.kind === 'root' ? 15 : n.kind === 'cluster' ? 13 : 11.5;
        const fontSize = px / scale;
        const weight = n.kind === 'leaf' ? (isOrigin || isSelected ? 600 : 500) : 700;
        const text = n.shortLabel ?? n.label;
        const fontFamily =
          n.kind === 'leaf'
            ? '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif'
            : '"Space Grotesk", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';
        ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const ty = y + r + (n.kind === 'cluster' ? 4.5 : 3) + 2 / scale;
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3.5 / scale;
        ctx.strokeStyle = palette.labelHalo;
        ctx.strokeText(text, x, ty);
        ctx.fillStyle = n.kind === 'leaf' && !inFocus ? palette.labelMuted : palette.label;
        ctx.fillText(text, x, ty);

        if (n.kind === 'cluster' && scale >= 0.8) {
          const sub = clusterMeta[n.cluster].tagline;
          ctx.font = `500 ${10 / scale}px "JetBrains Mono", monospace`;
          ctx.strokeText(sub, x, ty + fontSize * 1.2);
          ctx.fillStyle = withAlpha(color, 0.95);
          ctx.fillText(sub, x, ty + fontSize * 1.2);
        }
      }

      ctx.restore();
    },
    [radiusOf, theme, accentCanvas.hex, focus, selectedId, selectedRevealedLabels, pathNodes, pathIndex, palette, reducedMotion],
  );

  const paintPointerArea = useCallback(
    (n: GraphNode, paintColor: string, ctx: CanvasRenderingContext2D, scale: number) => {
      if (n.x === undefined || n.y === undefined) return;
      const r = radiusOf(n) + (isMobile ? 10 : 4) / scale;
      ctx.fillStyle = paintColor;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();
    },
    [radiusOf, isMobile],
  );

  const originColor = useMemo(() => {
    const origin = focus?.originId ? nodeById.get(focus.originId) : undefined;
    if (!origin || origin.cluster === 'root') return accentCanvas.hex;
    return getNodeColor(origin, theme, accentCanvas.hex);
  }, [focus, nodeById, theme, accentCanvas.hex]);

  const linkColor = useCallback(
    (l: GraphLink) => {
      const key = linkKey(l);
      if (focus) {
        if (!focus.edges.has(key)) return palette.linkDim;
        if (focus.mode === 'path') return theme === 'dark' ? 'rgba(226,232,240,0.9)' : 'rgba(15,23,42,0.85)';
        return withAlpha(originColor, focus.mode === 'hover' ? 0.85 : 0.6);
      }
      return l.type === 'cross' ? `rgba(${accentCanvas.rgb}, ${theme === 'dark' ? 0.3 : 0.26})` : palette.link;
    },
    [focus, palette, theme, originColor, accentCanvas.rgb],
  );

  const linkWidth = useCallback(
    (l: GraphLink) => {
      if (focus?.edges.has(linkKey(l))) return focus.mode === 'path' ? 2.8 : 1.9;
      return l.type === 'cross' ? 0.9 : 1.2;
    },
    [focus],
  );

  const linkDash = useCallback(
    (l: GraphLink) => (l.type === 'cross' && !(focus?.edges.has(linkKey(l)) ?? false) ? [2.5, 2.5] : null),
    [focus],
  );

  const particles = useCallback(
    (l: GraphLink) => (!reducedMotion && pathEdges.has(linkKey(l)) ? 3 : 0),
    [pathEdges, reducedMotion],
  );

  const linkVisible = useCallback(
    (l: GraphLink) => {
      const s = nodeById.get(endpointId(l.source));
      const t = nodeById.get(endpointId(l.target));
      return !!s && !!t && isVisible(s) && isVisible(t);
    },
    [nodeById, isVisible],
  );

  const handleEngineStop = useCallback(() => {
    if (!initialFitDone.current) {
      initialFitDone.current = true;
      if (!userMovedCamera.current) fit(0);
    }
    if (physicsActiveRef.current) {
      onLayoutChange?.();
    }
  }, [fit, onLayoutChange]);

  return (
    <div
      className="graph-surface absolute inset-0"
      onWheel={() => (userMovedCamera.current = true)}
      onPointerDown={() => (userMovedCamera.current = true)}
      role="application"
      aria-label="Interactive knowledge graph. Press Ctrl+K to search nodes, arrow keys to pan, and plus/minus to zoom."
    >
      <ForceGraph2D<GraphNode, GraphLink>
        ref={fgRef}
        // force-graph mutates link endpoints into node objects at runtime; types are intentionally loose here.
        graphData={data as never}
        width={width}
        height={height}
        backgroundColor="rgba(0,0,0,0)"
        nodeId="id"
        nodeLabel={() => ''}
        nodeVal={(n) => radiusOf(n) ** 2 / 16}
        nodeRelSize={4}
        nodeVisibility={(n) => isVisible(n)}
        nodeCanvasObject={drawNode}
        nodeCanvasObjectMode={() => 'replace'}
        nodePointerAreaPaint={paintPointerArea}
        linkVisibility={linkVisible}
        linkColor={linkColor}
        linkWidth={linkWidth}
        linkLineDash={linkDash}
        linkDirectionalParticles={particles}
        linkDirectionalParticleWidth={3.2}
        linkDirectionalParticleSpeed={0.007}
        linkDirectionalParticleColor={() => accentCanvas.hex}
        warmupTicks={0}
        cooldownTicks={physicsActive && !reducedMotion ? 250 : 0}
        d3AlphaDecay={0.025}
        d3VelocityDecay={0.32}
        minZoom={0.2}
        maxZoom={8}
        autoPauseRedraw={!(selectedId && !reducedMotion)}
        enableNodeDrag={!isMobile}
        onEngineStop={handleEngineStop}
        onNodeHover={(n) => {
          onHover(n ? (n as GraphNode).id : null);
        }}
        onNodeClick={(n) => {
          const id = (n as GraphNode).id;
          onSelect(id);
          focusNode(id);
        }}
        onNodeDrag={() => {
          if (!physicsActiveRef.current) {
            physicsActiveRef.current = true;
            setPhysicsActive(true);
            window.requestAnimationFrame(() => fgRef.current?.d3ReheatSimulation());
          }
        }}
        onNodeDragEnd={(n) => {
          const node = n as GraphNode;
          node.fx = node.x;
          node.fy = node.y;
          onLayoutChange?.();
        }}
        onBackgroundClick={() => {
          onHover(null);
          onSelect(null);
        }}
      />
    </div>
  );
}
