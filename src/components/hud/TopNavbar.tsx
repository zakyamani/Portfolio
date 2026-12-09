import { useEffect, useState } from 'react';
import { Download, FileText, Moon, Network, Search, Sun } from 'lucide-react';
import { profile } from '../../data/profileMeta';
import type { ThemeMode, ViewMode } from '../../types/graph';
import { loadOrangeLogo } from '../../utils/brandLogo';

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
 * Mode-aware top bar:
 * - In Classic CV mode (default): docked architectural header aligned with the 6xl dossier grid.
 * - In Graph mode: floating HUD overlay preserving the edge-to-edge interactive canvas.
 */
export default function TopNavbar({ view, onViewChange, theme, onToggleTheme, onOpenSearch }: TopNavbarProps) {
  const [logoSrc, setLogoSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadOrangeLogo().then(({ dataUrl }) => {
      if (active) setLogoSrc(dataUrl);
    });
    return () => {
      active = false;
    };
  }, []);

  const docked = view === 'classic';

  const identity = (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-300/85 bg-zinc-200/60 p-1 dark:border-white/10 dark:bg-white/[0.04]">
        {logoSrc && <img src={logoSrc} alt="" width={28} height={28} className="h-full w-full object-contain" />}
      </div>
      <div className="min-w-0 leading-tight">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            <span className="md:hidden">{profile.shortName}</span>
            <span className="hidden md:inline">{profile.name}</span>
          </p>
          <span className="hidden items-center gap-1 rounded border border-brand-500/25 bg-brand-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-brand-600 sm:inline-flex dark:text-brand-400">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-brand-500" />
            ITB &apos;29
          </span>
        </div>
        <p className="hidden truncate font-mono text-[11px] text-zinc-500 xl:block dark:text-zinc-400">
          {profile.status}
        </p>
      </div>
    </div>
  );

  const searchTrigger = (
    <button
      type="button"
      onClick={onOpenSearch}
      className={`group hidden items-center gap-2.5 text-xs text-zinc-600 transition-colors hover:text-zinc-950 lg:flex dark:text-zinc-400 dark:hover:text-zinc-100 ${
        docked
          ? 'h-9 rounded-lg border border-zinc-300/85 bg-zinc-200/50 pl-3 pr-2 hover:border-zinc-400/80 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/15'
          : 'glass h-11 rounded-xl pl-3.5 pr-2.5'
      }`}
      aria-label="Search nodes (Ctrl+K)"
      aria-keyshortcuts="Control+K Meta+K"
    >
      <Search className="h-3.5 w-3.5 text-zinc-400 group-hover:text-brand-500" aria-hidden="true" />
      <span className="w-36 text-left">Search graph…</span>
      <span className="flex items-center gap-1" aria-hidden="true">
        <kbd className="kbd">{isMac ? '⌘' : 'Ctrl'}</kbd>
        <kbd className="kbd">K</kbd>
      </span>
    </button>
  );

  const controls = (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        onClick={onOpenSearch}
        className="hud-icon-btn lg:hidden"
        aria-label="Search nodes (Ctrl+K)"
      >
        <Search className="h-4 w-4" />
      </button>

      <div
        role="radiogroup"
        aria-label="View mode"
        className="flex items-center rounded-lg border border-zinc-300/85 bg-zinc-200/65 p-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]"
      >
        {(
          [
            { v: 'classic', label: 'Classic CV', Icon: FileText },
            { v: 'graph', label: 'Graph', Icon: Network },
          ] as const
        ).map(({ v, label, Icon }) => {
          const active = view === v;
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={v === 'classic' ? 'Classic CV Mode (structured)' : 'Graph Mode (interactive)'}
              onClick={() => onViewChange(v)}
              className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-all ${
                active
                  ? 'bg-[#f4f5f7] text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-brand-500' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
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
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-500 sm:px-3"
        aria-label="Download CV (PDF)"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden md:inline">Download CV</span>
      </a>
    </div>
  );

  if (docked) {
    return (
      <header className="no-print fixed inset-x-0 top-0 z-30 h-14 border-b border-zinc-300/85 bg-[#e4e6eb]/90 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#090a0e]/90">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            {identity}
            {searchTrigger}
          </div>
          <nav aria-label="View controls">{controls}</nav>
        </div>
      </header>
    );
  }

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:p-5">
      <div className="pointer-events-auto flex min-w-0 items-center gap-2">
        <div className="glass flex min-w-0 items-center rounded-xl px-2.5 py-1.5 pr-3.5">{identity}</div>
        {searchTrigger}
      </div>
      <nav aria-label="View controls" className="glass pointer-events-auto rounded-xl p-1">
        {controls}
      </nav>
    </header>
  );
}
