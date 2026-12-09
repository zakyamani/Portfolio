import type { ThemeMode } from '../types/graph';

export type AccentTheme = 'orange' | 'purple' | 'blue' | 'green' | 'monochrome';

export interface AccentThemeConfig {
  id: AccentTheme;
  label: string;
  /** Swatch hex displayed in the theme picker button & menu. */
  swatch: string;
  /** Canvas & SVG RGB values per light/dark mode. */
  canvas: Record<
    ThemeMode,
    {
      /** Primary accent hex (used by ForceGraph2D root node & particles). */
      hex: string;
      /** Comma-separated RGB string for `rgba(${rgb}, a)`. */
      rgb: string;
      /** Secondary/frontier RGB tuple for BFS loading screen. */
      secondary: readonly [number, number, number];
      /** RGB tuple used to tint the monogram logo. */
      logoRgb: readonly [number, number, number];
    }
  >;
}

export const ACCENT_THEMES: Record<AccentTheme, AccentThemeConfig> = {
  orange: {
    id: 'orange',
    label: 'Orange',
    swatch: '#f97316',
    canvas: {
      dark: { hex: '#f97316', rgb: '249, 115, 22', secondary: [251, 146, 60], logoRgb: [249, 115, 22] },
      light: { hex: '#ea580c', rgb: '234, 88, 12', secondary: [217, 119, 6], logoRgb: [234, 88, 12] },
    },
  },
  purple: {
    id: 'purple',
    label: 'Purple',
    swatch: '#a855f7',
    canvas: {
      dark: { hex: '#a855f7', rgb: '168, 85, 247', secondary: [192, 132, 252], logoRgb: [168, 85, 247] },
      light: { hex: '#9333ea', rgb: '147, 51, 234', secondary: [126, 34, 206], logoRgb: [147, 51, 234] },
    },
  },
  blue: {
    id: 'blue',
    label: 'Blue',
    swatch: '#3b82f6',
    canvas: {
      dark: { hex: '#3b82f6', rgb: '59, 130, 246', secondary: [96, 165, 250], logoRgb: [59, 130, 246] },
      light: { hex: '#2563eb', rgb: '37, 99, 235', secondary: [29, 78, 216], logoRgb: [37, 99, 235] },
    },
  },
  green: {
    id: 'green',
    label: 'Green',
    swatch: '#10b981',
    canvas: {
      dark: { hex: '#10b981', rgb: '16, 185, 129', secondary: [52, 211, 153], logoRgb: [16, 185, 129] },
      light: { hex: '#059669', rgb: '5, 150, 105', secondary: [4, 120, 87], logoRgb: [5, 150, 105] },
    },
  },
  monochrome: {
    id: 'monochrome',
    label: 'Monochrome',
    swatch: '#71717a',
    canvas: {
      dark: { hex: '#e4e4e7', rgb: '228, 228, 231', secondary: [161, 161, 170], logoRgb: [228, 228, 231] },
      light: { hex: '#27272a', rgb: '39, 39, 42', secondary: [82, 82, 91], logoRgb: [39, 39, 42] },
    },
  },
};

export const ACCENT_THEME_LIST: AccentThemeConfig[] = [
  ACCENT_THEMES.orange,
  ACCENT_THEMES.purple,
  ACCENT_THEMES.blue,
  ACCENT_THEMES.green,
  ACCENT_THEMES.monochrome,
];

export function isAccentTheme(value: string | null): value is AccentTheme {
  return value === 'orange' || value === 'purple' || value === 'blue' || value === 'green' || value === 'monochrome';
}
