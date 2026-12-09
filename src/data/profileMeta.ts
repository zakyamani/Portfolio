import type { ClusterType, ThemeMode } from '../types/graph';

/**
 * Profile metadata, contact info, and cluster colour configuration.
 * Single source of truth for everything that is not a graph node/edge.
 */
export const profile = {
  name: 'Muhammad Zaky Amani',
  shortName: 'Zaky Amani',
  headline: 'Informatics Engineering Student @ ITB | Competitive Programmer & Math Enthusiast',
  status: 'Informatics Engineering @ ITB • GPA 3.90',
  summary:
    'Undergraduate Informatics Engineering student at Institut Teknologi Bandung (GPA 3.90/4.00) passionate about ' +
    'competitive programming, algorithmic problem setting, and mathematics education. ICPC Asia Jakarta 2026 Regional ' +
    'Finalist (7th Nationally) and Bakti BCA Scholarship Awardee.',
  email: 'mzakyrice@gmail.com',
  linkedin: {
    label: 'linkedin.com/in/zaky-amani',
    url: 'https://www.linkedin.com/in/zaky-amani',
  },
  location: 'Bandung, Indonesia',
  /** Relative to Vite's BASE_URL. */
  cvFile: 'cv/Muhammad_Zaky_Amani_CV.pdf',
  cvFileName: 'Muhammad_Zaky_Amani_CV.pdf',
} as const;

export interface ClusterMeta {
  /** Full display label (as used in the CV). */
  label: string;
  /** Compact label used in filter pills. */
  shortLabel: string;
  /** Concise subtitle rendered beneath cluster hubs on the canvas. */
  tagline: string;
  /** Node colours per theme. */
  color: Record<ThemeMode, string>;
}

export const clusterMeta: Record<ClusterType, ClusterMeta> = {
  root: {
    label: 'Profile',
    shortLabel: 'Profile',
    tagline: 'Overview',
    color: { dark: '#4d7dff', light: '#004dff' },
  },
  education: {
    label: 'Education',
    shortLabel: 'Education',
    tagline: 'Academics',
    color: { dark: '#38bdf8', light: '#0284c7' },
  },
  experience: {
    label: 'Experience',
    shortLabel: 'Experience',
    tagline: 'Roles & Teaching',
    color: { dark: '#a78bfa', light: '#7c3aed' },
  },
  honors: {
    label: 'Honors & Awards',
    shortLabel: 'Honors',
    tagline: 'Contests & Grants',
    color: { dark: '#fbbf24', light: '#d97706' },
  },
  skills: {
    label: 'Skills & Interests',
    shortLabel: 'Skills',
    tagline: 'Tech & Domains',
    color: { dark: '#34d399', light: '#059669' },
  },
  contact: {
    label: 'Contact',
    shortLabel: 'Contact',
    tagline: 'Get in Touch',
    color: { dark: '#f472b6', light: '#db2777' },
  },
};

/** Canvas palette per theme (background, labels, edges). */
export const canvasPalette: Record<
  ThemeMode,
  {
    background: string;
    label: string;
    labelMuted: string;
    labelHalo: string;
    link: string;
    linkCross: string;
    linkDim: string;
    grid: string;
  }
> = {
  dark: {
    background: '#070b14',
    label: 'rgba(226, 232, 240, 0.95)',
    labelMuted: 'rgba(148, 163, 184, 0.9)',
    labelHalo: 'rgba(7, 11, 20, 0.85)',
    link: 'rgba(148, 163, 184, 0.28)',
    linkCross: 'rgba(129, 140, 248, 0.32)',
    linkDim: 'rgba(148, 163, 184, 0.06)',
    grid: 'rgba(148, 163, 184, 0.07)',
  },
  light: {
    background: '#f8fafc',
    label: 'rgba(15, 23, 42, 0.92)',
    labelMuted: 'rgba(71, 85, 105, 0.9)',
    labelHalo: 'rgba(248, 250, 252, 0.9)',
    link: 'rgba(71, 85, 105, 0.3)',
    linkCross: 'rgba(79, 70, 229, 0.3)',
    linkDim: 'rgba(71, 85, 105, 0.07)',
    grid: 'rgba(15, 23, 42, 0.06)',
  },
};
