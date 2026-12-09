import { useCallback, useEffect, useState } from 'react';
import { isAccentTheme, type AccentTheme } from '../data/accentThemes';
import type { ThemeMode } from '../types/graph';

const THEME_STORAGE_KEY = 'theme';
const ACCENT_STORAGE_KEY = 'accent';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    /* ignore storage errors (private mode) */
  }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function getInitialAccent(): AccentTheme {
  if (typeof window === 'undefined') return 'orange';
  try {
    const stored = window.localStorage.getItem(ACCENT_STORAGE_KEY);
    if (isAccentTheme(stored)) return stored;
  } catch {
    /* ignore */
  }
  return 'orange';
}

/**
 * Dark/Light theme + Accent color state.
 * Syncs `class="dark"` and `data-accent="..."` on <html> and persists choices to localStorage.
 */
export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [accent, setAccent] = useState<AccentTheme>(getInitialAccent);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.accent = accent;
    try {
      window.localStorage.setItem(ACCENT_STORAGE_KEY, accent);
    } catch {
      /* ignore */
    }
  }, [accent]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);

  return { theme, setTheme, toggleTheme, accent, setAccent };
}
