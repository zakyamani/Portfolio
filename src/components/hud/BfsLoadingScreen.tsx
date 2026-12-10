import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Terminal } from 'lucide-react';
import { ACCENT_THEMES, type AccentTheme } from '../../data/accentThemes';
import { getNodeColor } from '../../data/profileMeta';
import type { ThemeMode, ViewMode } from '../../types/graph';
import {
  BACKDROP_RGB,
  BACKDROP_STYLE,
  projectBackdropNodes,
  wobbleX,
  wobbleY,
  type BackdropLayout,
} from '../../utils/backdropLayout';
import { useWindowSize } from '../../hooks/useWindowSize';

interface BfsLoadingScreenProps {
  active: boolean;
  /** Incrementing ID so each trigger generates a fresh BFS traversal & message sequence. */
  runId: number;
  /** 'initial' runs slightly longer on first visit; 'switch' zooms in from the current page first. */
  mode: 'initial' | 'switch';
  /** View being left (used during the zoom-in enter transition on page switch). */
  fromView: ViewMode;
  /** Destination view so zoom-out lands 1:1 on either Classic CV backdrop or live Graph Mode. */
  targetView: ViewMode;
  layout: BackdropLayout;
  theme: ThemeMode;
  accent: AccentTheme;
  /** Fires once the enter veil is fully opaque so the parent can swap views invisibly. */
  onEntered?: () => void;
  onComplete: () => void;
}

interface BfsSnapshot {
  visited: Set<number>;
  inQueue: Set<number>;
  current: number | null;
  activeEdges: Set<number>;
  treeEdges: Set<number>;
  queueList: number[];
}

interface BfsRun {
  snapshots: BfsSnapshot[];
  source: number;
  target: number;
  pathNodes: Set<number>;
  pathEdges: Set<number>;
  shortestDist: number;
}

type Rgb = readonly [number, number, number];

/** Signature phrases requested by the user. */
const CORE_CP_PHRASES = [
  'Accessing adjacency list',
  'Accessing the parent node',
  'Finding bug',
  'Avoiding WA',
  'Looking for editorial',
  'Avoiding TLE',
  'Pray for AC',
] as const;

/** Additional competitive-programming & graph-traversal status lines. */
const EXTRA_CP_PHRASES = [
  'Enabling fast I/O: cin.tie(nullptr)',
  'Pushing frontier to std::queue',
  'Checking constraints (N <= 2e5)',
  'Avoiding MLE on 256 MB limit',
  'Stress-testing corner cases (N = 1)',
  'Checking 64-bit overflow (long long)',
  'Relaxing unweighted edges in O(V + E)',
  'Backtracking parent[] pointers',
] as const;

const PENULTIMATE_PHRASE = 'Looking for the shortest path';
const FINAL_PHRASE = 'Path founded';

const SOURCE_ID = 'zaky-amani';
/** Size (px) of the miniature graph before it zooms to full-screen. */
const MINI_MAX_WIDTH = 520;
const MINI_MAX_HEIGHT = 300;
/** Radius multiplier applied while the graph is miniature so nodes stay legible. */
const MINI_NODE_BOOST = 3.2;
const CARD_PAD = 20;

/** Simple seeded PRNG so each runId produces a distinct, deterministic BFS route and phrase list. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(arr: readonly T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Runs a real BFS over the background graph from the root to a far-away vertex and records every step. */
function simulateBfs(layout: BackdropLayout, seed: number): BfsRun {
  const rand = mulberry32(seed * 977 + 1337);
  const n = layout.nodes.length;
  const source = layout.idxById.get(SOURCE_ID) ?? 0;

  const adj = layout.outgoing.map((hops) => shuffleWithRng(hops, rand));

  // First pass: distances, so the target can be picked among the farthest vertices.
  const distAll = new Array<number>(n).fill(-1);
  distAll[source] = 0;
  const order = [source];
  for (let h = 0; h < order.length; h++) {
    for (const hop of layout.outgoing[order[h]]) {
      if (distAll[hop.neighborIdx] < 0) {
        distAll[hop.neighborIdx] = distAll[order[h]] + 1;
        order.push(hop.neighborIdx);
      }
    }
  }
  const maxDist = Math.max(...distAll);
  const farthest = shuffleWithRng(
    distAll.flatMap((d, i) => (d === maxDist ? [i] : [])),
    rand,
  );
  const target = farthest[0] ?? source;

  const visited = new Set<number>([source]);
  const inQueue = new Set<number>([source]);
  const treeEdges = new Set<number>();
  const parent = new Map<number, { node: number; edge: number } | null>([[source, null]]);
  const dist = new Map<number, number>([[source, 0]]);
  const queue: number[] = [source];
  const snapshots: BfsSnapshot[] = [];

  const pushSnap = (current: number | null, activeEdges: Set<number>) => {
    snapshots.push({
      visited: new Set(visited),
      inQueue: new Set(inQueue),
      current,
      activeEdges: new Set(activeEdges),
      treeEdges: new Set(treeEdges),
      queueList: [...queue],
    });
  };

  pushSnap(null, new Set());

  while (queue.length > 0) {
    const u = queue.shift()!;
    inQueue.delete(u);
    pushSnap(u, new Set());

    for (const hop of adj[u]) {
      const v = hop.neighborIdx;
      if (visited.has(v)) continue;
      visited.add(v);
      inQueue.add(v);
      parent.set(v, { node: u, edge: hop.edgeIdx });
      dist.set(v, (dist.get(u) ?? 0) + 1);
      treeEdges.add(hop.edgeIdx);
      queue.push(v);
      pushSnap(u, new Set([hop.edgeIdx]));
    }

    if (u === target) break;
  }

  const pathNodes = new Set<number>();
  const pathEdges = new Set<number>();
  let cur: number | null = target;
  while (cur !== null) {
    pathNodes.add(cur);
    const p: { node: number; edge: number } | null | undefined = parent.get(cur);
    if (p) pathEdges.add(p.edge);
    cur = p ? p.node : null;
  }

  return { snapshots, source, target, pathNodes, pathEdges, shortestDist: dist.get(target) ?? 0 };
}

function buildMessageSequence(seed: number, mode: 'initial' | 'switch'): string[] {
  const rand = mulberry32(seed * 733 + 42);
  if (mode === 'initial') {
    const extraPick = shuffleWithRng(EXTRA_CP_PHRASES, rand)[0];
    const body = [
      'Accessing adjacency list',
      'Accessing the parent node',
      extraPick,
      'Finding bug',
      'Avoiding WA',
      'Looking for editorial',
      'Avoiding TLE',
      'Pray for AC',
    ];
    return [...body, PENULTIMATE_PHRASE, FINAL_PHRASE];
  }

  const corePicks = shuffleWithRng(CORE_CP_PHRASES, rand).slice(0, 3);
  const extraPicks = shuffleWithRng(EXTRA_CP_PHRASES, rand).slice(0, 2);
  const mixed = shuffleWithRng([...corePicks, ...extraPicks], rand);
  return [...mixed, PENULTIMATE_PHRASE, FINAL_PHRASE];
}

const parseRgb = (s: string): Rgb => {
  const [r, g, b] = s.split(',').map((v) => Number(v.trim()));
  return [r, g, b];
};
const parseHex = (hex: string): Rgb => {
  const v = hex.replace('#', '');
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rgba = (c: Rgb, a: number) => `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a.toFixed(3)})`;
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Smooth quintic ease-in-out: gentle takeoff, unmistakable glide, silky settle into 1:1 alignment. */
const easeInOutQuart = (t: number) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

interface MiniGeometry {
  /** Scale of the miniature graph relative to the full-screen background graph. */
  scale: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
}

function computeMiniGeometry(xs: Float64Array, ys: Float64Array, width: number, height: number): MiniGeometry {
  const scale = Math.min(0.86, MINI_MAX_WIDTH / width, MINI_MAX_HEIGHT / height);
  const cx = width / 2;
  const cy = height / 2;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    minX = Math.min(minX, xs[i]);
    maxX = Math.max(maxX, xs[i]);
    minY = Math.min(minY, ys[i]);
    maxY = Math.max(maxY, ys[i]);
  }
  return {
    scale,
    left: cx + (minX - cx) * scale - CARD_PAD,
    right: cx + (maxX - cx) * scale + CARD_PAD,
    top: cy + (minY - cy) * scale - CARD_PAD,
    bottom: cy + (maxY - cy) * scale + CARD_PAD,
  };
}

/**
 * Full-screen algorithmic loading overlay. A miniature copy of the Classic CV background graph runs a live
 * Breadth-First Search while Competitive Programming status logs cycle. When the shortest path is found, the
 * graph zooms to full size and lands exactly on the background graph.
 */
export default function BfsLoadingScreen({
  active,
  runId,
  mode,
  fromView,
  targetView,
  layout,
  theme,
  accent,
  onEntered,
  onComplete,
}: BfsLoadingScreenProps) {
  return (
    <AnimatePresence>
      {active && (
        <LoaderOverlay
          key={`bfs-loader-${runId}`}
          runId={runId}
          mode={mode}
          fromView={fromView}
          targetView={targetView}
          layout={layout}
          theme={theme}
          accent={accent}
          onEntered={onEntered}
          onComplete={onComplete}
        />
      )}
    </AnimatePresence>
  );
}

interface LoaderOverlayProps {
  runId: number;
  mode: 'initial' | 'switch';
  fromView: ViewMode;
  targetView: ViewMode;
  layout: BackdropLayout;
  theme: ThemeMode;
  accent: AccentTheme;
  onEntered?: () => void;
  onComplete: () => void;
}

type LoaderPhase = 'entering' | 'loading' | 'zooming';

function LoaderOverlay({
  runId,
  mode,
  fromView,
  targetView,
  layout,
  theme,
  accent,
  onEntered,
  onComplete,
}: LoaderOverlayProps) {
  const { width, height } = useWindowSize();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<LoaderPhase>(mode === 'switch' ? 'entering' : 'loading');

  // Freeze the layout snapshot for this loader run so external updates never restart the animation.
  const [frozenLayout] = useState(layout);
  const bfs = useMemo(() => simulateBfs(frozenLayout, runId), [frozenLayout, runId]);
  const messages = useMemo(() => buildMessageSequence(runId, mode), [runId, mode]);
  const projected = useMemo(() => projectBackdropNodes(frozenLayout, width, height), [frozenLayout, width, height]);
  const mini = useMemo(
    () => computeMiniGeometry(projected.xs, projected.ys, width, height),
    [projected, width, height],
  );

  const themeRef = useRef(theme);
  themeRef.current = theme;
  const accentRef = useRef(accent);
  accentRef.current = accent;
  const projectedRef = useRef(projected);
  projectedRef.current = projected;
  const miniRef = useRef(mini);
  miniRef.current = mini;
  const onEnteredRef = useRef(onEntered);
  onEnteredRef.current = onEntered;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reducedMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const enterMs = mode === 'switch' ? (reducedMotion ? 320 : 950) : 0;
    const loadMs = mode === 'initial' ? 3200 : 2300;
    const zoomMs = reducedMotion ? 550 : mode === 'initial' ? 1400 : 1200;
    const start = performance.now();
    const { nodes, edges } = frozenLayout;
    const nodeCount = nodes.length;
    const curX = new Float64Array(nodeCount);
    const curY = new Float64Array(nodeCount);
    let raf = 0;
    let finished = false;
    let enteredFired = enterMs === 0;
    let zoomStarted = false;
    let lastProgressUpdate = 0;

    const finish = () => {
      if (finished) return;
      finished = true;
      window.cancelAnimationFrame(raf);
      if (!enteredFired) {
        enteredFired = true;
        onEnteredRef.current?.();
      }
      onCompleteRef.current();
    };

    const draw = (now: number, enterT: number, p: number, zt: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const themeMode = themeRef.current;
      const dark = themeMode === 'dark';
      const style = BACKDROP_STYLE[themeMode];
      const palette = BACKDROP_RGB[themeMode];
      const accentCanvas = ACCENT_THEMES[accentRef.current].canvas[themeMode];
      const orange = parseRgb(accentCanvas.rgb);
      const neutral = parseRgb(palette.neutral);
      const bg = parseRgb(palette.bg);
      const amber: Rgb = accentCanvas.secondary;

      const { xs, ys, fitScale } = projectedRef.current;
      const { scale: s0 } = miniRef.current;
      const isEntering = enterMs > 0 && enterT < 1;
      const isZooming = zt > 0;
      const isGraphTarget = (isEntering ? fromView : targetView) === 'graph';
      const cx = w / 2;
      const cy = h / 2;

      // Symmetric 3-phase timelines:
      // - Entering (switch only): full-screen departing page zooms IN to miniature BFS graph while veil fades in.
      // - Loading: miniature BFS traversal runs on opaque veil.
      // - Zooming: miniature graph zooms OUT 1:1 into the arriving page (Classic CV or Graph Mode).
      let cardFade = 1;
      let scaleT = 0;
      let styleFade = 1;
      let bgAlpha = 1;
      let graphAlpha = 1;

      if (isEntering) {
        scaleT = 1 - easeInOutQuart(smoothstep(0.06, 0.96, enterT));
        bgAlpha = smoothstep(0.0, 0.72, enterT);
        styleFade = easeInOutCubic(smoothstep(0.16, 0.92, enterT));
        graphAlpha = smoothstep(0.0, 0.16, enterT);
        cardFade = smoothstep(0.65, 1.0, enterT);
      } else if (isZooming) {
        cardFade = 1 - smoothstep(0.0, 0.24, zt);
        scaleT = easeInOutQuart(smoothstep(0.04, 0.88, zt));
        styleFade = 1 - easeInOutCubic(smoothstep(0.45, 0.94, zt));
        bgAlpha = 1 - smoothstep(0.46, 0.92, zt);
        graphAlpha = 1 - smoothstep(0.86, 1.0, zt);
      }

      const s = Math.pow(s0, 1 - scaleT);
      const boost = 1 + (MINI_NODE_BOOST - 1) * (1 - scaleT);
      const timeSec = now / 1000;

      const pathFound = p >= 0.81;
      const bfsRatio = Math.min(1, p / 0.8);
      const snap = bfs.snapshots[Math.min(bfs.snapshots.length - 1, Math.floor(bfsRatio * bfs.snapshots.length))];

      // Backdrop veil: stays solid during the first half of zoom-out so the expanding graph is crystal clear.
      if (bgAlpha > 0.002) {
        ctx.fillStyle = rgba(bg, bgAlpha);
        ctx.fillRect(0, 0, w, h);

        // Subtle warm ambient radial glow behind the graph while loading/expanding
        const glowR = Math.min(w, h) * (0.3 + 0.22 * scaleT);
        const rad = ctx.createRadialGradient(cx, cy, 8, cx, cy, glowR);
        rad.addColorStop(0, rgba(orange, bgAlpha * (dark ? 0.09 : 0.06)));
        rad.addColorStop(1, rgba(orange, 0));
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, w, h);
      }

      if (graphAlpha <= 0.002) return;
      ctx.globalAlpha = graphAlpha;

      for (let i = 0; i < nodeCount; i++) {
        const ph = nodes[i].phase;
        const wx = isGraphTarget ? 0 : wobbleX(ph, timeSec);
        const wy = isGraphTarget ? 0 : wobbleY(ph, timeSec);
        curX[i] = cx + (xs[i] + wx - cx) * s;
        curY[i] = cy + (ys[i] + wy - cy) * s;
      }

      // Edges
      for (let i = 0; i < edges.length; i++) {
        const ed = edges[i];
        const isCross = ed.type === 'cross';
        const onPath = pathFound && bfs.pathEdges.has(i);

        const bgColor = isCross ? orange : neutral;
        const bgAlphaEdge = isCross ? style.crossEdge : style.hierEdge;
        let color: Rgb = neutral;
        let alpha = dark ? 0.2 : 0.22;
        let lw = 1;
        let glow = false;

        if (onPath) {
          color = orange;
          alpha = 1;
          lw = 2.6;
          glow = true;
        } else if (pathFound) {
          alpha = 0.11;
        } else if (snap.activeEdges.has(i)) {
          color = orange;
          alpha = 0.95;
          lw = 2.1;
        } else if (snap.treeEdges.has(i)) {
          color = orange;
          alpha = 0.55;
          lw = 1.5;
        }

        const x1 = curX[ed.sourceIdx];
        const y1 = curY[ed.sourceIdx];
        const x2 = curX[ed.targetIdx];
        const y2 = curY[ed.targetIdx];

        if (glow && styleFade > 0.005) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.setLineDash([]);
          ctx.strokeStyle = rgba(orange, 0.24 * styleFade);
          ctx.lineWidth = lerp(2.5, 6, styleFade);
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.lineCap = 'butt';
        }

        const endEdgeAlpha = isGraphTarget
          ? isCross
            ? dark
              ? 0.14
              : 0.18
            : dark
              ? 0.22
              : 0.26
          : bgAlphaEdge;
        const endEdgeWidth = isGraphTarget ? (isCross ? 0.95 : 1.35) : 0.85;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.setLineDash(isCross && !onPath && alpha < 0.5 ? [3.5, 4.5] : []);
        ctx.strokeStyle = rgba(mixRgb(bgColor, color, styleFade), lerp(endEdgeAlpha, alpha, styleFade));
        ctx.lineWidth = lerp(endEdgeWidth, lw, styleFade);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Vertices
      for (let i = 0; i < nodeCount; i++) {
        const v = nodes[i];
        const x = curX[i];
        const y = curY[i];
        const isHub = v.kind === 'root' || v.kind === 'cluster';
        const isEndpoint = i === bfs.source || i === bfs.target;
        const onPath = pathFound && bfs.pathNodes.has(i);
        const isCurrent = !pathFound && snap.current === i;
        const queued = !pathFound && snap.inQueue.has(i);
        const isVisited = snap.visited.has(i);
        const dimmed = pathFound && !onPath;

        let fill: Rgb = neutral;
        let fillA = 0.3;
        let stroke: Rgb = neutral;
        let strokeA = 0.28;
        let ringA = 0;
        const ringColor: Rgb = orange;

        if (onPath || isCurrent) {
          fill = orange;
          fillA = 1;
          stroke = orange;
          strokeA = 1;
          ringA = 0.48;
        } else if (queued) {
          fill = orange;
          fillA = 0.4;
          stroke = amber;
          strokeA = 1;
        } else if (isVisited) {
          fill = neutral;
          fillA = 0.75;
          stroke = orange;
          strokeA = 0.6;
        }
        if (dimmed) {
          fillA *= 0.4;
          strokeA *= 0.4;
        }
        if (isEndpoint && !onPath && !isCurrent) {
          stroke = orange;
          strokeA = 0.9;
          ringA = 0.35;
        }

        const targetRadius = isGraphTarget ? v.graphRadius * fitScale : v.r;
        const rScreen = lerp(v.r * s * boost, targetRadius, scaleT);
        const bgRing = isHub && !isGraphTarget ? style.hubRing : 0;
        const ringAlpha = lerp(bgRing, Math.max(ringA, bgRing), styleFade);
        const ringOffset = 3.8 * (1 - 0.45 * (1 - scaleT));

        // Soft orange radial halo on shortest-path vertices as they glide into place
        if ((onPath || isCurrent) && styleFade > 0.02) {
          const glowR = rScreen * 3.8 + 6 * styleFade;
          const halo = ctx.createRadialGradient(x, y, rScreen * 0.4, x, y, glowR);
          halo.addColorStop(0, rgba(orange, 0.28 * styleFade));
          halo.addColorStop(1, rgba(orange, 0));
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(x, y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        if (ringAlpha > 0.003) {
          ctx.beginPath();
          ctx.arc(x, y, rScreen + ringOffset, 0, Math.PI * 2);
          ctx.strokeStyle = rgba(ringColor, ringAlpha);
          ctx.lineWidth = lerp(0.8, 1.2, styleFade);
          ctx.stroke();
        }

        const endFillColor: Rgb = isGraphTarget
          ? v.cluster === 'root'
            ? orange
            : parseHex(getNodeColor(v, themeMode))
          : neutral;
        const endFillAlpha = isGraphTarget ? 0.92 : style.node;

        ctx.beginPath();
        ctx.arc(x, y, rScreen, 0, Math.PI * 2);
        ctx.fillStyle = rgba(mixRgb(endFillColor, fill, styleFade), lerp(endFillAlpha, fillA, styleFade));
        ctx.fill();
        if (strokeA * styleFade > 0.003) {
          ctx.strokeStyle = rgba(stroke, strokeA * styleFade);
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }

        if (isEndpoint && cardFade > 0.02) {
          ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = rgba(orange, cardFade);
          ctx.fillText(i === bfs.source ? 'S' : 'T', x, y - rScreen - 6);
        }
      }

      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);

      if (enterMs > 0 && elapsed < enterMs) {
        draw(now, elapsed / enterMs, 0, 0);
        raf = window.requestAnimationFrame(tick);
        return;
      }

      if (!enteredFired) {
        enteredFired = true;
        setPhase('loading');
        onEnteredRef.current?.();
      }

      const loadElapsed = elapsed - enterMs;
      const p = Math.min(1, loadElapsed / loadMs);

      if (p >= 1) {
        if (!zoomStarted) {
          zoomStarted = true;
          setProgress(1);
          setPhase('zooming');
        }
        const zt = Math.min(1, (loadElapsed - loadMs) / zoomMs);
        draw(now, 1, p, zt);
        if (zt >= 1) {
          finish();
          return;
        }
      } else {
        if (now - lastProgressUpdate > 32) {
          lastProgressUpdate = now;
          setProgress(p);
        }
        draw(now, 1, p, 0);
      }
      raf = window.requestAnimationFrame(tick);
    };

    // Paint frame 0 immediately so initial load is opaque and switch starts seamlessly from the current page.
    draw(start, enterMs > 0 ? 0 : 1, 0, 0);
    raf = window.requestAnimationFrame(tick);

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [frozenLayout, bfs, mode]);

  const pathFoundPhase = progress >= 0.81;
  const bfsRatio = Math.min(1, progress / 0.8);
  const snap = bfs.snapshots[Math.min(bfs.snapshots.length - 1, Math.floor(bfsRatio * bfs.snapshots.length))];

  // Map progress to the current status message, reserving the final 19% exclusively for "Path founded"
  const msgIdx = pathFoundPhase
    ? messages.length - 1
    : Math.min(messages.length - 2, Math.floor((progress / 0.81) * (messages.length - 1)));
  const currentMessage = messages[msgIdx] ?? FINAL_PHRASE;

  const labelOf = (idx: number) => (idx === bfs.source ? 'S' : idx === bfs.target ? 'T' : String(idx));
  const hudWidth = Math.max(mini.right - mini.left, Math.min(340, width - 32));
  const hudLeft = width / 2 - hudWidth / 2;

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={`Loading: ${currentMessage}`}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.08, ease: 'easeOut' }}
      className={`no-print fixed inset-0 z-[60] select-none text-zinc-900 dark:text-zinc-100 ${
        phase === 'loading'
          ? 'bg-[#d5d8df] dark:bg-[#090a0e]'
          : phase === 'zooming'
            ? 'pointer-events-none bg-transparent'
            : 'bg-transparent'
      }`}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />

      <motion.div
        initial={{ opacity: mode === 'switch' ? 0 : 1, y: mode === 'switch' ? 10 : 0 }}
        animate={{ opacity: phase === 'loading' ? 1 : 0, y: phase === 'loading' ? 0 : 10 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0"
      >
        {/* Top BFS Telemetry Strip */}
        <div
          className="absolute flex items-center justify-between font-mono text-[11px] text-zinc-500 dark:text-zinc-400"
          style={{ left: hudLeft, width: hudWidth, bottom: height - mini.top + 10 }}
        >
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${pathFoundPhase ? 'bg-brand-500' : 'animate-pulse bg-brand-500'}`}
            />
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">BFS(S → T)</span>
            <span className="text-zinc-400 dark:text-zinc-600">·</span>
            <span className="truncate">
              {pathFoundPhase
                ? `dist = ${bfs.shortestDist}`
                : `q = [${snap.queueList.slice(0, 4).map(labelOf).join(', ')}${snap.queueList.length > 4 ? ', …' : ''}]`}
            </span>
          </span>

          <span
            className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider ${
              pathFoundPhase
                ? 'border-brand-500/40 bg-brand-500/15 text-brand-700 dark:text-brand-300'
                : 'border-zinc-300/80 bg-zinc-200/60 text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400'
            }`}
          >
            {pathFoundPhase ? 'VERDICT: AC' : 'RUNNING'}
          </span>
        </div>

        <div className="absolute" style={{ left: hudLeft, width: hudWidth, top: mini.bottom + 14 }}>
          {/* Thin Progress Bar */}
          <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-300/80 dark:bg-white/[0.08]">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${(progress * 100).toFixed(1)}%` }} />
          </div>

          {/* Competitive Programming Status Log Line */}
          <div className="mt-3.5 flex min-h-[28px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 font-mono text-xs sm:text-[13px]">
              {pathFoundPhase ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-500" aria-hidden="true" />
              ) : (
                <Terminal className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-500" aria-hidden="true" />
              )}
              <AnimatePresence mode="wait">
                <motion.span
                  key={currentMessage}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.11 }}
                  className={`truncate ${
                    pathFoundPhase
                      ? 'font-semibold text-brand-700 dark:text-brand-400'
                      : 'font-medium text-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  {currentMessage}
                  {!pathFoundPhase && (
                    <span className="text-zinc-400 dark:text-zinc-500" aria-hidden="true">
                      …
                    </span>
                  )}
                </motion.span>
              </AnimatePresence>
            </div>

            <span className="shrink-0 font-mono text-[11px] text-zinc-500 tabular-nums dark:text-zinc-500">
              {Math.round(progress * 100)}%
            </span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
