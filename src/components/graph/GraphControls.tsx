import { useEffect, useRef, useState } from 'react';
import { Check, ChevronUp, Layers, Maximize2, RotateCcw, Route, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ACCENT_THEMES, type AccentTheme } from '../../data/accentThemes';
import { clusterMeta } from '../../data/profileMeta';
import type { ClusterFilter, ThemeMode } from '../../types/graph';

interface GraphControlsProps {
  filter: ClusterFilter;
  onFilterChange: (f: ClusterFilter) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onReset: () => void;
  onOpenPathFinder: () => void;
  pathActive: boolean;
  onClearPath: () => void;
  theme: ThemeMode;
  accent: AccentTheme;
}

const FILTERS: { value: ClusterFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'education', label: clusterMeta.education.shortLabel },
  { value: 'experience', label: clusterMeta.experience.shortLabel },
  { value: 'projects', label: clusterMeta.projects.shortLabel },
  { value: 'honors', label: clusterMeta.honors.shortLabel },
  { value: 'skills', label: clusterMeta.skills.shortLabel },
  { value: 'contact', label: clusterMeta.contact.shortLabel },
];

/** Bottom HUD: cluster filter dropdown on the left; camera controls & Path Finder on the right. */
export default function GraphControls({
  filter,
  onFilterChange,
  onZoomIn,
  onZoomOut,
  onFit,
  onReset,
  onOpenPathFinder,
  pathActive,
  onClearPath,
  theme,
  accent,
}: GraphControlsProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filterOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!filterRef.current?.contains(e.target as Node)) setFilterOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [filterOpen]);

  const currentFilter = FILTERS.find((f) => f.value === filter) ?? FILTERS[0];
  const colorOf = (value: ClusterFilter) =>
    value === 'all' ? ACCENT_THEMES[accent].canvas[theme].hex : clusterMeta[value].color[theme];
  const currentColor = colorOf(currentFilter.value);

  return (
    <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 sm:bottom-5 sm:left-5 sm:right-5">
      {/* Collapsible cluster filter button + upward menu */}
      <div ref={filterRef} className="pointer-events-auto relative">
        {filterOpen && (
          <div
            role="radiogroup"
            aria-label="Filter by cluster"
            className="glass-strong absolute bottom-full left-0 mb-2 w-48 rounded-2xl p-1.5"
          >
            <p className="px-2.5 pb-1.5 pt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
              Filter Cluster
            </p>
            <div className="space-y-0.5">
              {FILTERS.map(({ value, label }) => {
                const active = filter === value;
                const color = colorOf(value);
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      onFilterChange(value);
                      setFilterOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-brand-500/15 text-brand-700 dark:text-brand-300'
                        : 'text-zinc-700 hover:bg-zinc-900/[0.06] dark:text-zinc-300 dark:hover:bg-white/[0.07]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                        aria-hidden="true"
                      />
                      {label}
                    </span>
                    {active && <Check className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setFilterOpen((o) => !o)}
          aria-expanded={filterOpen}
          aria-haspopup="menu"
          aria-label={`Cluster filter: ${currentFilter.label}`}
          title="Filter graph by cluster"
          className="glass inline-flex h-11 items-center gap-2 rounded-2xl px-3.5 text-xs font-medium text-zinc-800 transition-colors hover:border-brand-500/45 dark:text-zinc-100"
        >
          <Layers className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: currentColor, boxShadow: `0 0 8px ${currentColor}` }}
            aria-hidden="true"
          />
          <span>{currentFilter.label}</span>
          <ChevronUp
            className={`ml-0.5 h-3.5 w-3.5 text-zinc-500 transition-transform duration-150 dark:text-zinc-400 ${
              filterOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Camera & tools (right-aligned) */}
      <div className="pointer-events-auto ml-auto flex items-center gap-2">
        <div className="glass flex items-center gap-0.5 rounded-2xl p-1" role="group" aria-label="Camera controls">
          <button type="button" className="hud-icon-btn" onClick={onZoomIn} aria-label="Zoom in" title="Zoom in (+)">
            <ZoomIn className="h-4 w-4" />
          </button>
          <button type="button" className="hud-icon-btn" onClick={onZoomOut} aria-label="Zoom out" title="Zoom out (−)">
            <ZoomOut className="h-4 w-4" />
          </button>
          <button type="button" className="hud-icon-btn" onClick={onFit} aria-label="Fit to screen" title="Fit to screen (0)">
            <Maximize2 className="h-4 w-4" />
          </button>
          <button type="button" className="hud-icon-btn" onClick={onReset} aria-label="Reset graph" title="Reset graph">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div className="glass flex items-center gap-0.5 rounded-2xl p-1">
          <button
            type="button"
            className="hud-btn"
            onClick={onOpenPathFinder}
            aria-label="Open Shortest Path Finder"
            title="Find the shortest path between two nodes (BFS)"
          >
            <Route className="h-4 w-4 text-brand-500" />
            <span className="hidden sm:inline">Path Finder</span>
          </button>
          {pathActive && (
            <button type="button" className="hud-icon-btn" onClick={onClearPath} aria-label="Clear path" title="Clear path">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
