import { useEffect, useRef, useState } from 'react';
import { Check, Download, Moon, Network, Palette, Search, Sun } from 'lucide-react';
import { ACCENT_THEMES, ACCENT_THEME_LIST, type AccentTheme } from '../../data/accentThemes';
import { profile } from '../../data/profileMeta';
import type { ThemeMode, ViewMode } from '../../types/graph';

interface TopNavbarProps {
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  onNavigateSection: (sectionId: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  accent: AccentTheme;
  onAccentChange: (a: AccentTheme) => void;
  onOpenSearch: () => void;
}

export const cvHref = `${import.meta.env.BASE_URL}${profile.cvFile}`;

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

const SECTION_SHORTCUTS = [
  { id: 'sec-about', label: 'About' },
  { id: 'sec-education', label: 'Education' },
  { id: 'sec-experience', label: 'Experience' },
  { id: 'sec-honors', label: 'Achievement' },
  { id: 'sec-tech-stack', label: 'Tech Stack' },
  { id: 'sec-contact', label: 'Contact' },
] as const;

/**
 * Mode-aware top bar:
 * - Left: section shortcut buttons.
 * - Center: Search graph bar (Ctrl+K).
 * - Right: Graph Mode toggle, Accent Theme picker, Dark/Light toggle, Download CV.
 */
export default function TopNavbar({
  view,
  onViewChange,
  onNavigateSection,
  theme,
  onToggleTheme,
  accent,
  onAccentChange,
  onOpenSearch,
}: TopNavbarProps) {
  const [accentMenuOpen, setAccentMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accentMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccentMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccentMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [accentMenuOpen]);

  const docked = view === 'classic';
  const isGraph = view === 'graph';
  const activeAccentConfig = ACCENT_THEMES[accent];

  const sectionLinks = (
    <nav aria-label="Section shortcuts" className="no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto">
      {SECTION_SHORTCUTS.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onNavigateSection(s.id)}
          className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-900/[0.06] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white"
        >
          {s.label}
        </button>
      ))}
    </nav>
  );

  const searchBar = (
    <button
      type="button"
      onClick={onOpenSearch}
      className={`group flex items-center gap-2 text-xs text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 ${
        docked
          ? 'h-8 rounded-lg border border-zinc-300/85 bg-zinc-200/50 pl-3 pr-2 hover:border-zinc-400/80 sm:h-9 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/15'
          : 'glass h-10 rounded-xl pl-3.5 pr-2.5'
      }`}
      aria-label="Search graph (Ctrl+K)"
      aria-keyshortcuts="Control+K Meta+K"
    >
      <Search className="h-3.5 w-3.5 shrink-0 text-zinc-400 group-hover:text-brand-500" aria-hidden="true" />
      <span className="hidden w-28 text-left sm:inline md:w-36">Search graph…</span>
      <span className="hidden items-center gap-1 sm:flex" aria-hidden="true">
        <kbd className="kbd">{isMac ? '⌘' : 'Ctrl'}</kbd>
        <kbd className="kbd">K</kbd>
      </span>
    </button>
  );

  const controls = (
    <div className="flex shrink-0 items-center gap-1">
      {/* Single Graph Mode Toggle (Default: Classic CV) */}
      <button
        type="button"
        role="switch"
        aria-checked={isGraph}
        aria-label="Toggle Graph Mode"
        onClick={() => onViewChange(isGraph ? 'classic' : 'graph')}
        className={`inline-flex h-8 items-center gap-2 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
          isGraph
            ? 'border-brand-500/45 bg-brand-500/15 text-brand-700 dark:text-brand-300'
            : 'border-zinc-300/85 bg-zinc-200/55 text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/15 dark:hover:text-white'
        }`}
        title={isGraph ? 'Switch back to Classic CV' : 'Switch to interactive Graph Mode'}
      >
        <Network className={`h-3.5 w-3.5 ${isGraph ? 'text-brand-600 dark:text-brand-400' : ''}`} aria-hidden="true" />
        <span className="hidden sm:inline">Graph Mode</span>
        <span
          aria-hidden="true"
          className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
            isGraph ? 'bg-brand-600' : 'bg-zinc-400/60 dark:bg-white/15'
          }`}
        >
          <span
            className={`inline-block h-3 w-3 rounded-full bg-white shadow-sm transition-transform ${
              isGraph ? 'translate-x-3.5' : 'translate-x-0.5'
            }`}
          />
        </span>
      </button>

      {/* Accent Theme Picker (Orange, Purple, Blue, Green, Monochrome) */}
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setAccentMenuOpen((o) => !o)}
          className="hud-icon-btn relative"
          aria-label={`Accent theme: ${activeAccentConfig.label}`}
          aria-haspopup="menu"
          aria-expanded={accentMenuOpen}
          title={`Theme: ${activeAccentConfig.label}`}
        >
          <Palette className="h-4 w-4" aria-hidden="true" />
          <span
            className="absolute bottom-1.5 right-1.5 h-2 w-2 rounded-full ring-1 ring-[#d5d8df] dark:ring-[#090a0e]"
            style={{ backgroundColor: activeAccentConfig.swatch }}
            aria-hidden="true"
          />
        </button>

        {accentMenuOpen && (
          <div
            role="menu"
            aria-label="Choose accent theme"
            className="glass-strong absolute right-0 top-full z-50 mt-2 w-44 rounded-xl p-1.5"
          >
            <p className="px-2.5 pb-1 pt-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Color Theme
            </p>
            {ACCENT_THEME_LIST.map((item) => {
              const selected = item.id === accent;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    onAccentChange(item.id);
                    setAccentMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                    selected
                      ? 'bg-brand-500/15 text-zinc-950 dark:text-white'
                      : 'text-zinc-700 hover:bg-zinc-900/[0.06] dark:text-zinc-300 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/20"
                    style={{ backgroundColor: item.swatch }}
                    aria-hidden="true"
                  />
                  <span className="flex-1">{item.label}</span>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" />}
                </button>
              );
            })}
          </div>
        )}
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
        <span className="hidden xl:inline">Download CV</span>
      </a>
    </div>
  );

  if (docked) {
    return (
      <header className="no-print fixed inset-x-0 top-0 z-30 h-14 border-b border-zinc-400/40 bg-[#d5d8df]/80 backdrop-blur-md dark:border-white/[0.06] dark:bg-[#090a0e]/80">
        <div className="grid h-full w-full grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 sm:px-8 lg:px-10">
          <div className="min-w-0 justify-self-start">{sectionLinks}</div>
          <div className="justify-self-center">{searchBar}</div>
          <nav aria-label="View controls" className="justify-self-end">
            {controls}
          </nav>
        </div>
      </header>
    );
  }

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-30 grid grid-cols-[1fr_auto_1fr] items-start gap-2 p-3 sm:p-5">
      <div className="glass pointer-events-auto hidden min-w-0 justify-self-start rounded-xl px-1.5 py-1 lg:block">
        {sectionLinks}
      </div>
      <div className="pointer-events-auto col-start-2 justify-self-center">{searchBar}</div>
      <nav aria-label="View controls" className="glass pointer-events-auto justify-self-end rounded-xl p-1">
        {controls}
      </nav>
    </header>
  );
}
