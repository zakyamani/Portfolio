import { Layers, Maximize2, RotateCcw, Route, X, ZoomIn, ZoomOut } from 'lucide-react';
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
  { value: 'honors', label: clusterMeta.honors.shortLabel },
  { value: 'experience', label: clusterMeta.experience.shortLabel },
  { value: 'skills', label: clusterMeta.skills.shortLabel },
  { value: 'education', label: clusterMeta.education.shortLabel },
];

/** Bottom-left HUD: cluster filter (doubles as legend), zoom/reset controls, and the Path Finder entry point. */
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
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-col items-start gap-2 sm:bottom-5 sm:left-5 sm:right-auto">
      {/* Cluster filter */}
      <div
        role="radiogroup"
        aria-label="Filter by cluster"
        className="glass no-scrollbar pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl p-1"
      >
        <span className="hidden items-center pl-2 pr-1 text-slate-400 sm:flex" aria-hidden="true">
          <Layers className="h-4 w-4" />
        </span>
        {FILTERS.map(({ value, label }) => {
          const active = filter === value;
          const color =
            value === 'all' ? ACCENT_THEMES[accent].canvas[theme].hex : clusterMeta[value].color[theme];
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onFilterChange(value)}
              className={`flex h-8 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors ${
                active
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                aria-hidden="true"
              />
              {label}
            </button>
          );
        })}
      </div>

      {/* Camera & tools */}
      <div className="pointer-events-auto flex items-center gap-2">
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
