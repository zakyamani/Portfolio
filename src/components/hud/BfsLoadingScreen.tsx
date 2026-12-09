import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Terminal } from 'lucide-react';
import type { ThemeMode } from '../../types/graph';

interface BfsLoadingScreenProps {
  active: boolean;
  /** Incrementing ID so each trigger generates a fresh BFS traversal & message sequence. */
  runId: number;
  /** 'initial' runs slightly longer on first visit; 'switch' is brisker when changing pages. */
  mode: 'initial' | 'switch';
  theme: ThemeMode;
  onComplete: () => void;
}

interface BfsVertex {
  id: number;
  label: string;
  x: number;
  y: number;
  layer: number;
}

interface BfsEdge {
  id: string;
  u: number;
  v: number;
  optional?: boolean;
}

interface BfsSnapshot {
  visited: Set<number>;
  inQueue: Set<number>;
  current: number | null;
  activeEdges: Set<string>;
  treeEdges: Set<string>;
  queueList: number[];
  dist: Map<number, number>;
}

const VERTICES: BfsVertex[] = [
  { id: 0, label: 'S', x: 36, y: 88, layer: 0 },
  { id: 1, label: '1', x: 110, y: 34, layer: 1 },
  { id: 2, label: '2', x: 114, y: 88, layer: 1 },
  { id: 3, label: '3', x: 108, y: 142, layer: 1 },
  { id: 4, label: '4', x: 192, y: 26, layer: 2 },
  { id: 5, label: '5', x: 196, y: 68, layer: 2 },
  { id: 6, label: '6', x: 190, y: 110, layer: 2 },
  { id: 7, label: '7', x: 194, y: 150, layer: 2 },
  { id: 8, label: '8', x: 274, y: 38, layer: 3 },
  { id: 9, label: '9', x: 278, y: 88, layer: 3 },
  { id: 10, label: '10', x: 272, y: 138, layer: 3 },
  { id: 11, label: 'T', x: 348, y: 88, layer: 4 },
];

const BASE_EDGES: BfsEdge[] = [
  { id: '0-1', u: 0, v: 1 },
  { id: '0-2', u: 0, v: 2 },
  { id: '0-3', u: 0, v: 3 },
  { id: '1-2', u: 1, v: 2, optional: true },
  { id: '2-3', u: 2, v: 3, optional: true },
  { id: '1-4', u: 1, v: 4 },
  { id: '1-5', u: 1, v: 5, optional: true },
  { id: '2-5', u: 2, v: 5 },
  { id: '2-6', u: 2, v: 6 },
  { id: '3-6', u: 3, v: 6, optional: true },
  { id: '3-7', u: 3, v: 7 },
  { id: '4-5', u: 4, v: 5, optional: true },
  { id: '5-6', u: 5, v: 6, optional: true },
  { id: '6-7', u: 6, v: 7, optional: true },
  { id: '4-8', u: 4, v: 8 },
  { id: '5-8', u: 5, v: 8, optional: true },
  { id: '5-9', u: 5, v: 9 },
  { id: '6-9', u: 6, v: 9 },
  { id: '6-10', u: 6, v: 10, optional: true },
  { id: '7-10', u: 7, v: 10 },
  { id: '8-9', u: 8, v: 9, optional: true },
  { id: '9-10', u: 9, v: 10, optional: true },
  { id: '8-11', u: 8, v: 11 },
  { id: '9-11', u: 9, v: 11 },
  { id: '10-11', u: 10, v: 11 },
];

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

const edgeId = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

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

/** Runs an actual Breadth-First Search from vertex 0 (S) to vertex 11 (T) and records every step. */
function simulateBfs(seed: number) {
  const rand = mulberry32(seed * 977 + 1337);

  // Drop a few optional edges & shuffle adjacency order so different runs find different shortest paths
  const activeGraphEdges = BASE_EDGES.filter((e) => !e.optional || rand() > 0.3);

  // Also subtly vary which of the 3 target-incident edges is preferred by dropping 1 random target edge
  const targetEdges = ['8-11', '9-11', '10-11'];
  const droppedTargetEdge = targetEdges[Math.floor(rand() * targetEdges.length)];
  const edges = activeGraphEdges.filter((e) => e.id !== droppedTargetEdge);

  const adj = new Map<number, number[]>();
  for (const v of VERTICES) adj.set(v.id, []);
  for (const e of edges) {
    adj.get(e.u)!.push(e.v);
    adj.get(e.v)!.push(e.u);
  }
  adj.forEach((list, k) => adj.set(k, shuffleWithRng(list, rand)));

  const snapshots: BfsSnapshot[] = [];
  const visited = new Set<number>([0]);
  const inQueue = new Set<number>([0]);
  const treeEdges = new Set<string>();
  const parent = new Map<number, number | null>([[0, null]]);
  const dist = new Map<number, number>([[0, 0]]);
  const queue: number[] = [0];

  const pushSnap = (current: number | null, activeEdges: Set<string>) => {
    snapshots.push({
      visited: new Set(visited),
      inQueue: new Set(inQueue),
      current,
      activeEdges: new Set(activeEdges),
      treeEdges: new Set(treeEdges),
      queueList: [...queue],
      dist: new Map(dist),
    });
  };

  pushSnap(null, new Set());

  const TARGET = 11;
  while (queue.length > 0) {
    const u = queue.shift()!;
    inQueue.delete(u);
    const scanning = new Set<string>();

    for (const v of adj.get(u) ?? []) {
      const eid = edgeId(u, v);
      if (!visited.has(v)) {
        visited.add(v);
        inQueue.add(v);
        parent.set(v, u);
        dist.set(v, (dist.get(u) ?? 0) + 1);
        treeEdges.add(eid);
        scanning.add(eid);
        queue.push(v);
      }
    }

    pushSnap(u, scanning);
    if (u === TARGET || visited.has(TARGET) && (dist.get(u) ?? 0) >= (dist.get(TARGET) ?? 4)) {
      if (u === TARGET) break;
    }
  }

  // Reconstruct shortest path S -> ... -> T
  const pathNodes = new Set<number>();
  const pathEdges = new Set<string>();
  let cur: number | null | undefined = TARGET;
  while (cur != null) {
    pathNodes.add(cur);
    const p = parent.get(cur);
    if (p != null) pathEdges.add(edgeId(p, cur));
    cur = p;
  }

  return { edges, snapshots, pathNodes, pathEdges, shortestDist: dist.get(TARGET) ?? 4 };
}

function buildMessageSequence(seed: number, mode: 'initial' | 'switch'): string[] {
  const rand = mulberry32(seed * 733 + 42);
  if (mode === 'initial') {
    // Include the user's core phrases + 1 extra CP line in a natural order, ending with shortest path -> Path founded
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

  // On view switch: pick 5 varied CP lines (always mixing user phrases & extra CP phrases) -> shortest path -> Path founded
  const corePicks = shuffleWithRng(CORE_CP_PHRASES, rand).slice(0, 3);
  const extraPicks = shuffleWithRng(EXTRA_CP_PHRASES, rand).slice(0, 2);
  const mixed = shuffleWithRng([...corePicks, ...extraPicks], rand);
  return [...mixed, PENULTIMATE_PHRASE, FINAL_PHRASE];
}

/**
 * Full-screen algorithmic loading overlay displaying a live Breadth-First Search (BFS) traversal
 * and cycling Competitive Programming status logs culminating in "Path founded".
 */
export default function BfsLoadingScreen({
  active,
  runId,
  mode,
  theme,
  onComplete,
}: BfsLoadingScreenProps) {
  const [progress, setProgress] = useState(0);

  const bfs = useMemo(() => simulateBfs(runId), [runId]);
  const messages = useMemo(() => buildMessageSequence(runId, mode), [runId, mode]);

  useEffect(() => {
    if (!active) return;
    setProgress(0);

    const totalMs = mode === 'initial' ? 2750 : 1850;
    const start = performance.now();
    let raf = 0;
    let finished = false;

    const tick = (now: number) => {
      const elapsed = now - start;
      const p = Math.min(1, elapsed / totalMs);
      setProgress(p);

      if (p < 1) {
        raf = window.requestAnimationFrame(tick);
      } else if (!finished) {
        finished = true;
        onComplete();
      }
    };

    raf = window.requestAnimationFrame(tick);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !finished) {
        finished = true;
        window.cancelAnimationFrame(raf);
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [active, runId, mode, onComplete]);

  // First 80% of duration runs BFS wave expansion; final 20% highlights "Path founded"
  const pathFoundPhase = progress >= 0.81;
  const bfsRatio = Math.min(1, progress / 0.8);
  const snapIdx = Math.min(
    bfs.snapshots.length - 1,
    Math.floor(bfsRatio * bfs.snapshots.length),
  );
  const snap = bfs.snapshots[snapIdx];

  // Map progress to the current status message, reserving the final 19% exclusively for "Path founded"
  const msgIdx = pathFoundPhase
    ? messages.length - 1
    : Math.min(messages.length - 2, Math.floor((progress / 0.81) * (messages.length - 1)));
  const currentMessage = messages[msgIdx] ?? FINAL_PHRASE;

  const dark = theme === 'dark';
  const orange = dark ? '#f97316' : '#ea580c';
  const amber = dark ? '#fb923c' : '#d97706';

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="bfs-loader"
          role="status"
          aria-live="polite"
          aria-label={`Loading: ${currentMessage}`}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          className="no-print fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#e4e6eb] px-6 text-zinc-900 select-none dark:bg-[#090a0e] dark:text-zinc-100"
        >
          {/* Subtle radial orange glow behind the BFS graph */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-72 w-96 rounded-full opacity-60 blur-3xl"
            style={{
              background: dark
                ? 'radial-gradient(circle, rgba(249,115,22,0.14) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(234,88,12,0.10) 0%, transparent 70%)',
            }}
          />

          <div className="relative w-full max-w-md">
            {/* Top BFS Telemetry Strip */}
            <div className="mb-3 flex items-center justify-between font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    pathFoundPhase ? 'bg-brand-500' : 'animate-pulse bg-brand-500'
                  }`}
                />
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">BFS(S → T)</span>
                <span className="text-zinc-400 dark:text-zinc-600">·</span>
                <span>
                  {pathFoundPhase
                    ? `dist = ${bfs.shortestDist}`
                    : `q = [${snap.queueList
                        .slice(0, 4)
                        .map((id) => (id === 0 ? 'S' : id === 11 ? 'T' : id))
                        .join(', ')}${snap.queueList.length > 4 ? ', …' : ''}]`}
                </span>
              </span>

              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider ${
                  pathFoundPhase
                    ? 'border-brand-500/40 bg-brand-500/15 text-brand-700 dark:text-brand-300'
                    : 'border-zinc-300/80 bg-zinc-200/60 text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400'
                }`}
              >
                {pathFoundPhase ? 'VERDICT: AC' : 'RUNNING'}
              </span>
            </div>

            {/* Live BFS Graph SVG */}
            <div className="rounded-2xl border border-zinc-300/85 bg-[#eceef2]/75 p-3 backdrop-blur-sm dark:border-white/[0.08] dark:bg-[#0d1017]/80">
              <svg
                viewBox="0 0 384 176"
                className="h-44 w-full"
                aria-hidden="true"
              >
                {/* Edges */}
                {bfs.edges.map((e) => {
                  const u = VERTICES[e.u];
                  const v = VERTICES[e.v];
                  const onShortestPath = pathFoundPhase && bfs.pathEdges.has(e.id);
                  const isScanning = !pathFoundPhase && snap.activeEdges.has(e.id);
                  const isTree = snap.treeEdges.has(e.id);

                  let stroke = dark ? 'rgba(244,244,245,0.11)' : 'rgba(24,24,27,0.13)';
                  let width = 1.1;
                  let dash: string | undefined = '3 3.5';
                  let opacity = pathFoundPhase && !onShortestPath ? 0.28 : 1;

                  if (onShortestPath) {
                    stroke = orange;
                    width = 2.6;
                    dash = undefined;
                    opacity = 1;
                  } else if (isScanning) {
                    stroke = orange;
                    width = 2.1;
                    dash = undefined;
                  } else if (isTree) {
                    stroke = dark ? 'rgba(249,115,22,0.42)' : 'rgba(234,88,12,0.45)';
                    width = 1.5;
                    dash = undefined;
                  }

                  return (
                    <g key={e.id} opacity={opacity}>
                      {onShortestPath && (
                        <line
                          x1={u.x}
                          y1={u.y}
                          x2={v.x}
                          y2={v.y}
                          stroke={orange}
                          strokeWidth={6}
                          strokeLinecap="round"
                          opacity={0.22}
                        />
                      )}
                      <line
                        x1={u.x}
                        y1={u.y}
                        x2={v.x}
                        y2={v.y}
                        stroke={stroke}
                        strokeWidth={width}
                        strokeDasharray={dash}
                        strokeLinecap="round"
                      />
                    </g>
                  );
                })}

                {/* Vertices */}
                {VERTICES.map((v) => {
                  const isEndpoint = v.id === 0 || v.id === 11;
                  const onPath = pathFoundPhase && bfs.pathNodes.has(v.id);
                  const isCurrent = !pathFoundPhase && snap.current === v.id;
                  const inQueue = !pathFoundPhase && snap.inQueue.has(v.id);
                  const isVisited = snap.visited.has(v.id);
                  const r = isEndpoint ? 10.5 : 8;
                  const dimmed = pathFoundPhase && !onPath;

                  let fill = dark ? '#12151e' : '#e4e6eb';
                  let stroke = dark ? 'rgba(244,244,245,0.22)' : 'rgba(24,24,27,0.25)';
                  let textColor = dark ? '#a1a1aa' : '#52525b';
                  let strokeW = 1.3;

                  if (onPath || isCurrent) {
                    fill = orange;
                    stroke = orange;
                    textColor = '#ffffff';
                    strokeW = 2;
                  } else if (inQueue) {
                    fill = dark ? 'rgba(249,115,22,0.22)' : 'rgba(234,88,12,0.18)';
                    stroke = amber;
                    textColor = dark ? '#fdba74' : '#9a3412';
                    strokeW = 1.8;
                  } else if (isVisited) {
                    fill = dark ? '#1a1d27' : '#dfe2e8';
                    stroke = dark ? 'rgba(249,115,22,0.55)' : 'rgba(234,88,12,0.55)';
                    textColor = dark ? '#f4f4f5' : '#18181b';
                    strokeW = 1.5;
                  }

                  return (
                    <g key={v.id} opacity={dimmed ? 0.3 : 1}>
                      {(onPath || isCurrent) && (
                        <circle
                          cx={v.x}
                          cy={v.y}
                          r={r + 5}
                          fill="none"
                          stroke={orange}
                          strokeWidth={1.2}
                          opacity={0.45}
                        />
                      )}
                      <circle
                        cx={v.x}
                        cy={v.y}
                        r={r}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeW}
                      />
                      <text
                        x={v.x}
                        y={v.y + 0.5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={textColor}
                        className="font-mono text-[9px] font-bold"
                      >
                        {v.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Thin Progress Bar */}
            <div className="mt-3.5 h-1 w-full overflow-hidden rounded-full bg-zinc-300/80 dark:bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-brand-500"
                style={{ width: `${(progress * 100).toFixed(1)}%` }}
              />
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
      )}
    </AnimatePresence>
  );
}
