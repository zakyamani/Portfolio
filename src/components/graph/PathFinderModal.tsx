import { useEffect, useMemo, useRef, useState, type Ref } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowLeftRight, Route, Sparkles, X } from 'lucide-react';
import type { GraphNode, ThemeMode } from '../../types/graph';
import { clusterMeta, getNodeColor } from '../../data/profileMeta';
import { groupByCluster, type AdjacencyList } from '../../utils/graphHelpers';
import { findJourney } from '../../utils/shortestPath';

interface PathFinderModalProps {
  open: boolean;
  onClose: () => void;
  nodes: GraphNode[];
  adj: AdjacencyList;
  /** Root & cluster ids — skipped as intermediate stops when "avoid hubs" is on. */
  hubs: Set<string>;
  initialSource?: string | null;
  theme: ThemeMode;
  onPathFound: (path: string[] | null) => void;
}

const PRESETS: { from: string; to: string; label: string }[] = [
  { from: 'osn-math', to: 'icpc-2026', label: 'OSN Math 2023 → ICPC 2026' },
  { from: 'alkausar', to: 'arkavidia-11', label: 'IC Al Kausar → ARKAVIDIA 11.0' },
  { from: 'kmnr-19', to: 'bakti-bca', label: 'KMNR 19 → Bakti BCA' },
];

const CLUSTER_ORDER = ['root', 'education', 'experience', 'honors', 'skills', 'contact'] as const;

/** Modal to pick two nodes and visualise the BFS shortest path between them. */
export default function PathFinderModal({
  open,
  onClose,
  nodes,
  adj,
  hubs,
  initialSource,
  theme,
  onPathFound,
}: PathFinderModalProps) {
  const [from, setFrom] = useState('osn-math');
  const [to, setTo] = useState('icpc-2026');
  const [avoidHubs, setAvoidHubs] = useState(true);
  const [result, setResult] = useState<{ path: string[] | null; usedFallback: boolean } | null>(null);
  const firstFieldRef = useRef<HTMLSelectElement>(null);

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const groups = useMemo(() => groupByCluster(nodes), [nodes]);

  // Preset the source when opened from a node's drawer.
  useEffect(() => {
    if (!open) return;
    if (initialSource && byId.has(initialSource)) {
      setFrom(initialSource);
      if (initialSource === to) setTo(initialSource === 'icpc-2026' ? 'osn-math' : 'icpc-2026');
    }
    setResult(null);
    const t = window.setTimeout(() => firstFieldRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialSource]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const run = (src = from, dst = to, avoid = avoidHubs) => {
    const r = findJourney(adj, src, dst, hubs, avoid);
    setResult(r);
    onPathFound(r.path);
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
    setResult(null);
  };

  const renderSelect = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    ref?: Ref<HTMLSelectElement>,
  ) => (
    <label htmlFor={id} className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <select
        id={id}
        ref={ref}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setResult(null);
        }}
        className="h-10 w-full truncate rounded-xl border border-zinc-400/60 bg-[#d5d8df]/80 px-3 text-sm text-zinc-800 dark:border-white/10 dark:bg-zinc-800/70 dark:text-zinc-100"
      >
        {CLUSTER_ORDER.map((c) => (
          <optgroup key={c} label={clusterMeta[c].label}>
            {groups[c].map((n) => (
              <option key={n.id} value={n.id}>
                {n.shortLabel ?? n.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pathfinder-title"
            className="glass-strong scrollbar-thin max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl p-5 sm:max-w-lg sm:rounded-3xl sm:p-6"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="pathfinder-title" className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
                  <Route className="h-5 w-5 text-brand-500" aria-hidden="true" />
                  Shortest Path Finder
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Select two nodes to visualize the shortest Breadth-First Search (BFS) path connecting Zaky’s journey.
                </p>
              </div>
              <button type="button" className="hud-icon-btn -mr-2 -mt-1 shrink-0" onClick={onClose} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                run();
              }}
              className="space-y-4"
            >
              <div className="flex items-end gap-2">
                {renderSelect('pf-from', 'From', from, setFrom, firstFieldRef)}
                <button
                  type="button"
                  onClick={swap}
                  className="hud-icon-btn mb-0.5 h-9 w-9 shrink-0"
                  aria-label="Swap source and destination"
                  title="Swap"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>
                {renderSelect('pf-to', 'To', to, setTo)}
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200/80 p-3 text-sm dark:border-white/10">
                <input
                  type="checkbox"
                  checked={avoidHubs}
                  onChange={(e) => {
                    setAvoidHubs(e.target.checked);
                    setResult(null);
                  }}
                  className="mt-0.5 h-4 w-4 accent-brand-600"
                />
                <span>
                  <span className="font-medium text-slate-800 dark:text-slate-100">Bypass category hubs</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Traverse real cross-category relationships (skills, roles &amp; awards) instead of taking shortcuts
                    through Root/Cluster hubs.
                  </span>
                </span>
              </label>

              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setFrom(p.from);
                      setTo(p.to);
                      run(p.from, p.to);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 transition-colors hover:border-brand-400 hover:text-brand-600 dark:border-white/10 dark:text-slate-300 dark:hover:border-brand-400 dark:hover:text-brand-300"
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={from === to}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-glow transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Route className="h-4 w-4" aria-hidden="true" />
                {from === to ? 'Choose two different nodes' : 'Find Shortest Path'}
              </button>
            </form>

            {/* Result */}
            <div aria-live="polite">
              {result && (
                <div className="mt-5 border-t border-slate-200/80 pt-5 dark:border-white/10">
                  {result.path ? (
                    <>
                      <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">
                        Path found in{' '}
                        <strong className="text-slate-900 dark:text-white">
                          {result.path.length - 1} {result.path.length - 1 === 1 ? 'hop' : 'hops'}
                        </strong>
                        {result.usedFallback && (
                          <span className="block text-xs text-amber-600 dark:text-amber-400">
                            No direct cross-category route exists — showing path via Root/Cluster hubs.
                          </span>
                        )}
                      </p>
                      <ol className="space-y-0">
                        {result.path.map((id, i) => {
                          const n = byId.get(id)!;
                          const color = getNodeColor(n, theme);
                          const next = result.path![i + 1];
                          const rel = next ? adj.get(id)?.get(next) : undefined;
                          return (
                            <li key={id}>
                              <div className="flex items-center gap-3 rounded-xl px-2 py-1.5">
                                <span
                                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold text-white"
                                  style={{ backgroundColor: color }}
                                >
                                  {i + 1}
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">
                                    {n.label}
                                  </span>
                                  <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                                    {clusterMeta[n.cluster].label}
                                    {n.subtitle && n.kind === 'leaf' ? ` · ${n.subtitle}` : ''}
                                  </span>
                                </span>
                              </div>
                              {next && (
                                <div className="ml-[19px] flex items-center gap-2 border-l border-dashed border-slate-300 py-1 pl-4 text-[11px] text-slate-400 dark:border-white/15">
                                  <ArrowDown className="h-3 w-3" aria-hidden="true" />
                                  {rel === 'cross' ? 'cross-category relation' : 'hierarchy relation'}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                      <button
                        type="button"
                        onClick={onClose}
                        className="mt-4 h-10 w-full rounded-xl border border-slate-200 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-900/5 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                      >
                        View path on graph
                      </button>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500">No path found between the selected nodes.</p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
