import { Download, FileText, Moon, Network, Search, Sun } from 'lucide-react';
import { profile } from '../../data/profileMeta';
import type { ThemeMode, ViewMode } from '../../types/graph';

interface TopNavbarProps {
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}

export const cvHref = `${import.meta.env.BASE_URL}${profile.cvFile}`;

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/**
 * Floating top HUD.
 * Left: identity badge + status + search (Ctrl+K). Right: view switcher, theme toggle, CV download.
 */
export default function TopNavbar({ view, onViewChange, theme, onToggleTheme, onOpenSearch }: TopNavbarProps) {
  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:p-5">
      {/* ── Identity & search ── */}
      <div className="pointer-events-auto flex min-w-0 items-center gap-2">
        <div className="glass flex min-w-0 items-center gap-3 rounded-2xl py-1.5 pl-1.5 pr-3 sm:pr-4">
          <img
            src={`${import.meta.env.BASE_URL}logo.jpeg`}
            alt=""
            width={36}
            height={36}
            className="h-8 w-8 shrink-0 rounded-xl bg-white object-contain p-0.5 ring-1 ring-slate-200 sm:h-9 sm:w-9 dark:ring-white/10"
          />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              <span className="md:hidden">{profile.shortName}</span>
              <span className="hidden md:inline">{profile.name}</span>
            </p>
            <p className="hidden items-center gap-1.5 truncate text-xs text-slate-500 md:flex dark:text-slate-400">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-pulse-dot rounded-full bg-emerald-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="truncate">{profile.status}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSearch}
          className="glass group hidden h-12 items-center gap-2 rounded-2xl pl-3.5 pr-2.5 text-sm text-slate-500 transition-colors hover:text-slate-800 lg:flex dark:text-slate-400 dark:hover:text-white"
          aria-label="Search nodes (Ctrl+K)"
          aria-keyshortcuts="Control+K Meta+K"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span className="w-40 text-left">Search nodes…</span>
          <span className="flex items-center gap-1" aria-hidden="true">
            <kbd className="kbd">{isMac ? '⌘' : 'Ctrl'}</kbd>
            <kbd className="kbd">K</kbd>
          </span>
        </button>
      </div>

      {/* ── Controls ── */}
      <nav aria-label="View controls" className="glass pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-2xl p-1.5">
        <button
          type="button"
          onClick={onOpenSearch}
          className="hud-icon-btn lg:hidden"
          aria-label="Search nodes (Ctrl+K)"
        >
          <Search className="h-4 w-4" />
        </button>

        <div role="radiogroup" aria-label="View mode" className="flex items-center rounded-xl bg-slate-900/5 p-0.5 dark:bg-white/5">
          {(
            [
              { v: 'graph', label: 'Graph', Icon: Network },
              { v: 'classic', label: 'Classic CV', Icon: FileText },
            ] as const
          ).map(({ v, label, Icon }) => {
            const active = view === v;
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={v === 'graph' ? 'Graph Mode (interactive)' : 'Classic CV Mode (structured)'}
                onClick={() => onViewChange(v)}
                className={`flex h-8 items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-medium transition-all ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="hidden md:inline">{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="hud-icon-btn"
          aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <a
          href={cvHref}
          download={profile.cvFileName}
          className="inline-flex h-9 items-center gap-2 rounded-xl bg-brand-600 px-2.5 text-sm font-semibold text-white shadow-glow transition-colors hover:bg-brand-700 sm:px-3"
          aria-label="Download CV (PDF)"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Download CV</span>
        </a>
      </nav>
    </header>
  );
}
