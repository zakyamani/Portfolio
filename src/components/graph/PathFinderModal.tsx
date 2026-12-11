import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpDown, Check, ChevronDown, CornerDownLeft, Search, X } from 'lucide-react';
import type { ClusterType, GraphNode, ThemeMode } from '../../types/graph';
import { clusterMeta, getNodeColor } from '../../data/profileMeta';
import { groupByCluster, type AdjacencyList } from '../../utils/graphHelpers';
import { findJourney } from '../../utils/shortestPath';

interface PathFinderModalProps {
  open: boolean;
  onClose: () => void;
  nodes: GraphNode[];
  adj: AdjacencyList;
  /** Root & cluster ids — skipped as intermediate stops when "Bypass hubs" is on. */
  hubs: Set<string>;
  initialSource?: string | null;
  theme: ThemeMode;
  onPathFound: (path: string[] | null) => void;
}

const PRESETS: { from: string; to: string; label: string }[] = [
  { from: 'osn-math', to: 'icpc-2026', label: 'OSN Math → ICPC 2026' },
  { from: 'alkausar', to: 'arkavidia-11', label: 'Al Kausar → ARKAVIDIA' },
  { from: 'kenali-wajahmu', to: 'bakti-bca', label: 'KenaliWajahmu! → Bakti BCA' },
];

const CLUSTER_ORDER: ClusterType[] = ['root', 'education', 'experience', 'projects', 'honors', 'skills', 'contact'];

interface NodePickerProps {
  label: string;
  marker: 'from' | 'to';
  value: string;
  onChange: (id: string) => void;
  byId: Map<string, GraphNode>;
  groups: Record<ClusterType, GraphNode[]>;
  theme: ThemeMode;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

/** Compact searchable node combobox styled to match the graph HUD. */
function NodePicker({
  label,
  marker,
  value,
  onChange,
  byId,
  groups,
  theme,
  isOpen,
  onToggle,
  onClose,
}: NodePickerProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const selected = byId.get(value);
  const selectedColor = selected ? getNodeColor(selected, theme) : '#71717a';

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      const t = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(t);
    }
  }, [isOpen]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CLUSTER_ORDER.map((cluster) => {
      const items = groups[cluster].filter((n) => {
        if (!q) return true;
        return (
          n.label.toLowerCase().includes(q) ||
          (n.shortLabel?.toLowerCase().includes(q) ?? false) ||
          (n.subtitle?.toLowerCase().includes(q) ?? false) ||
          clusterMeta[cluster].label.toLowerCase().includes(q)
        );
      });
      return { cluster, items };
    }).filter((g) => g.items.length > 0);
  }, [groups, query]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
          isOpen
            ? 'border-brand-500/70 bg-white/70 dark:bg-white/[0.06]'
            : 'border-zinc-400/45 bg-white/45 hover:border-zinc-500/60 dark:border-white/[0.08] dark:bg-white/[0.025] dark:hover:border-white/15'
        }`}
      >
        <span className="flex w-4 shrink-0 items-center justify-center">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{
              backgroundColor: selectedColor,
              boxShadow: marker === 'from' ? `0 0 0 3px ${selectedColor}2e` : undefined,
            }}
          />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-500">
            {label}
          </span>
          <span className="block truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {selected?.label ?? 'Select node'}
          </span>
        </span>

        {selected && (
          <span className="hidden shrink-0 font-mono text-[11px] text-zinc-500 sm:inline dark:text-zinc-500">
            {clusterMeta[selected.cluster].shortLabel}
          </span>
        )}
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={`Select ${label} node`}
          className="glass-strong absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-zinc-400/55 shadow-2xl dark:border-white/12"
        >
          <div className="flex items-center gap-2 border-b border-zinc-300/70 px-3 dark:border-white/[0.08]">
            <Search className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter nodes…"
              className="h-9 w-full bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus-visible:ring-0 dark:text-zinc-100"
            />
          </div>

          <div className="scrollbar-thin max-h-56 overflow-y-auto p-1.5">
            {filteredGroups.length === 0 ? (
              <p className="px-2.5 py-4 text-center font-mono text-xs text-zinc-500">No matching nodes</p>
            ) : (
              filteredGroups.map(({ cluster, items }) => (
                <div key={cluster} className="mb-1.5 last:mb-0">
                  <p className="px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-500">
                    {clusterMeta[cluster].label}
                  </p>
                  {items.map((n) => {
                    const active = n.id === value;
                    const color = getNodeColor(n, theme);
                    return (
                      <button
                        key={n.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          onChange(n.id);
                          onClose();
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? 'bg-brand-500/15 font-medium text-brand-700 dark:text-brand-300'
                            : 'text-zinc-800 hover:bg-zinc-900/[0.06] dark:text-zinc-200 dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1 truncate">{n.label}</span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" />}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Clean, developer-grade BFS shortest path inspector modal. */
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
  const [openPicker, setOpenPicker] = useState<'from' | 'to' | null>(null);
  const pickerContainerRef = useRef<HTMLDivElement>(null);

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const groups = useMemo(() => groupByCluster(nodes), [nodes]);

  useEffect(() => {
    if (!open) return;
    setOpenPicker(null);
    if (initialSource && byId.has(initialSource)) {
      setFrom(initialSource);
      if (initialSource === to) setTo(initialSource === 'icpc-2026' ? 'osn-math' : 'icpc-2026');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialSource]);

  // Close open dropdown when clicking outside the route fields
  useEffect(() => {
    if (!openPicker) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!pickerContainerRef.current?.contains(e.target as Node)) setOpenPicker(null);
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [openPicker]);

  // Live BFS calculation — instant feedback without extra submit click
  const result = useMemo(() => {
    if (!open || from === to) return null;
    return findJourney(adj, from, to, hubs, avoidHubs);
  }, [open, adj, from, to, hubs, avoidHubs]);

  const applyToGraph = () => {
    if (!result?.path) return;
    onPathFound(result.path);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (openPicker) setOpenPicker(null);
        else onClose();
      } else if (e.key === 'Enter' && !openPicker && result?.path) {
        e.preventDefault();
        applyToGraph();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, openPicker, result]);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const hopCount = result?.path ? result.path.length - 1 : 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pathfinder-title"
            className="glass-strong flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-zinc-400/50 sm:max-w-lg sm:rounded-2xl dark:border-white/[0.09]"
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 400, damping: 34 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-300/70 px-5 py-3.5 dark:border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <h2 id="pathfinder-title" className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  Path Finder
                </h2>
                <span className="rounded border border-zinc-400/45 bg-zinc-200/60 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
                  BFS
                </span>
              </div>
              <button
                type="button"
                className="hud-icon-btn -mr-1.5 h-8 w-8"
                onClick={onClose}
                aria-label="Close Path Finder"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {/* Origin / Destination selector block */}
              <div ref={pickerContainerRef} className="flex items-center gap-2">
                <div className="min-w-0 flex-1 space-y-2">
                  <NodePicker
                    label="Source"
                    marker="from"
                    value={from}
                    onChange={setFrom}
                    byId={byId}
                    groups={groups}
                    theme={theme}
                    isOpen={openPicker === 'from'}
                    onToggle={() => setOpenPicker((p) => (p === 'from' ? null : 'from'))}
                    onClose={() => setOpenPicker(null)}
                  />
                  <NodePicker
                    label="Target"
                    marker="to"
                    value={to}
                    onChange={setTo}
                    byId={byId}
                    groups={groups}
                    theme={theme}
                    isOpen={openPicker === 'to'}
                    onToggle={() => setOpenPicker((p) => (p === 'to' ? null : 'to'))}
                    onClose={() => setOpenPicker(null)}
                  />
                </div>

                <button
                  type="button"
                  onClick={swap}
                  className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-400/45 bg-white/40 text-zinc-600 transition-colors hover:border-brand-500/50 hover:text-zinc-950 dark:border-white/[0.08] dark:bg-white/[0.025] dark:text-zinc-400 dark:hover:text-zinc-100"
                  aria-label="Swap source and target"
                  title="Swap source and target"
                >
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              </div>

              {/* Compact options row: Bypass hubs toggle + quick presets */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => {
                    const isCurrent = from === p.from && to === p.to;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setFrom(p.from);
                          setTo(p.to);
                          setOpenPicker(null);
                        }}
                        className={`rounded-lg border px-2 py-1 font-mono text-[11px] transition-colors ${
                          isCurrent
                            ? 'border-brand-500/45 bg-brand-500/12 text-brand-700 dark:text-brand-300'
                            : 'border-zinc-400/40 text-zinc-600 hover:border-zinc-500/60 hover:text-zinc-900 dark:border-white/[0.08] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-zinc-200'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={avoidHubs}
                    onClick={() => setAvoidHubs((v) => !v)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                      avoidHubs
                        ? 'border-brand-500 bg-brand-500'
                        : 'border-zinc-400/60 bg-zinc-300/80 dark:border-white/15 dark:bg-white/10'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                        avoidHubs ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                  <span className="font-mono text-[11px] text-zinc-600 dark:text-zinc-400" title="Skip Root & Cluster hub nodes when a direct cross-link path exists">
                    Bypass hubs
                  </span>
                </label>
              </div>

              {/* Live Path Output */}
              <div
                aria-live="polite"
                className="rounded-xl border border-zinc-400/40 bg-white/35 p-3.5 dark:border-white/[0.07] dark:bg-black/25"
              >
                {from === to ? (
                  <p className="py-3 text-center font-mono text-xs text-zinc-500">
                    Select two different nodes to compute a path.
                  </p>
                ) : result?.path ? (
                  <>
                    <div className="mb-3 flex items-center justify-between gap-2 border-b border-zinc-300/60 pb-2.5 dark:border-white/[0.07]">
                      <span className="font-mono text-xs font-medium text-zinc-800 dark:text-zinc-200">
                        {hopCount} {hopCount === 1 ? 'hop' : 'hops'}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {result.usedFallback ? 'via hub fallback' : avoidHubs ? 'cross-link route' : 'shortest route'}
                      </span>
                    </div>

                    <ol className="relative ml-2 border-l border-zinc-400/45 pl-5 dark:border-white/12">
                      {result.path.map((id, i) => {
                        const n = byId.get(id)!;
                        const color = getNodeColor(n, theme);
                        const next = result.path![i + 1];
                        const rel = next ? adj.get(id)?.get(next) : undefined;
                        const isEndpoint = i === 0 || i === result.path!.length - 1;

                        return (
                          <li key={id} className="relative pb-3 last:pb-0">
                            <span
                              aria-hidden="true"
                              className="absolute -left-[25px] top-[5px] flex h-3 w-3 items-center justify-center rounded-full border-2 border-[#dfe2e8] dark:border-[#0d0f14]"
                              style={{
                                backgroundColor: color,
                                boxShadow: isEndpoint ? `0 0 0 2px ${color}44` : undefined,
                              }}
                            />

                            <div className="flex items-baseline justify-between gap-3">
                              <span className="min-w-0 truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                {n.label}
                              </span>
                              <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-500">
                                {clusterMeta[n.cluster].shortLabel}
                              </span>
                            </div>

                            {next && (
                              <span className="mt-1 inline-block font-mono text-[10px] text-zinc-500 dark:text-zinc-500">
                                {rel === 'cross' ? '↳ cross-link' : '↳ hierarchy'}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </>
                ) : (
                  <p className="py-3 text-center font-mono text-xs text-zinc-500">No path found between these nodes.</p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-zinc-300/70 px-5 py-3 dark:border-white/[0.08]">
              <span className="hidden items-center gap-1.5 font-mono text-[11px] text-zinc-500 sm:inline-flex">
                <kbd className="kbd">↵</kbd> highlight
                <span className="mx-1 opacity-40">·</span>
                <kbd className="kbd">Esc</kbd> close
              </span>

              <div className="ml-auto flex items-center gap-2">
                <button type="button" onClick={onClose} className="hud-btn h-9 px-3 text-xs">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!result?.path}
                  onClick={applyToGraph}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>Show on graph</span>
                  <CornerDownLeft className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
