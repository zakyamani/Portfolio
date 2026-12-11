import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Check, Home, Moon, Network, Palette, Sun } from 'lucide-react';
import { ACCENT_THEMES, ACCENT_THEME_LIST, type AccentTheme } from '../../data/accentThemes';
import { profile } from '../../data/profileMeta';
import type { ThemeMode, ViewMode } from '../../types/graph';

interface TopNavbarProps {
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  accent: AccentTheme;
  onAccentChange: (a: AccentTheme) => void;
}

const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');
export const cvHref = `${import.meta.env.BASE_URL}${profile.cvFile}`;
const homeHref = `${BASE_PATH}/`;
const graphHref = `${BASE_PATH}/graph`;

/**
 * Mode-aware top bar:
 * - Left: Home (/) & Graph (/graph) page links.
 * - Right: Accent Theme picker, Dark/Light toggle.
 */
export default function TopNavbar({
  view,
  onViewChange,
  theme,
  onToggleTheme,
  accent,
  onAccentChange,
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

  const isHome = view === 'classic';
  const isGraph = view === 'graph';
  const activeAccentConfig = ACCENT_THEMES[accent];

  const handleNavClick = (target: ViewMode) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onViewChange(target);
  };

  const pageLinks = (
    <nav aria-label="Primary navigation" className="flex shrink-0 items-center gap-1">
      <a
        href={homeHref}
        onClick={handleNavClick('classic')}
        aria-current={isHome ? 'page' : undefined}
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
          isHome
            ? 'border-brand-500/45 bg-brand-500/15 text-brand-700 dark:text-brand-300'
            : 'border-transparent text-zinc-700 hover:bg-zinc-900/[0.06] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-white'
        }`}
      >
        <Home className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Home</span>
      </a>

      <a
        href={graphHref}
        onClick={handleNavClick('graph')}
        aria-current={isGraph ? 'page' : undefined}
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
          isGraph
            ? 'border-brand-500/45 bg-brand-500/15 text-brand-700 dark:text-brand-300'
            : 'border-transparent text-zinc-700 hover:bg-zinc-900/[0.06] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-white'
        }`}
      >
        <Network className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Graph</span>
      </a>
    </nav>
  );

  const controls = (
    <div className="flex shrink-0 items-center gap-1">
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
    </div>
  );

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-2 z-30 flex justify-center px-3 sm:top-2.5">
      <div className="glass pointer-events-auto flex items-center gap-1 rounded-2xl p-1">
        {pageLinks}
        <span className="mx-0.5 h-4 w-px bg-zinc-400/40 dark:bg-white/10" aria-hidden="true" />
        <div aria-label="Appearance controls">{controls}</div>
      </div>
    </header>
  );
}
