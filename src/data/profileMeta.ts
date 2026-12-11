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
    'an Informatics Engineering student at ITB who is most at home tackling mathematical logic, algorithmic puzzles, and efficient code. To me, programming isn’t just about getting an app to run. It’s about understanding how systems work from the ground up, whether I’m building a backend for a hackathon project, working on kernel-level memory management, or solving problems in competitive programming. Between classes and coding, I also enjoy teaching as a math tutor and running regularly to stay sharp.',
  email: 'mzakyrice@gmail.com',
  linkedin: {
    label: 'linkedin.com/in/zaky-amani',
    url: 'https://www.linkedin.com/in/zaky-amani',
  },
  github: {
    label: 'github.com/zakyamani',
    url: 'https://github.com/zakyamani',
  },
  codeforces: {
    label: 'zakyamanii',
    url: 'https://codeforces.com/profile/zakyamanii',
  },
  instagram: {
    label: '@mzakyamani',
    url: 'https://www.instagram.com/mzakyamani/',
  },
  x: {
    label: '@zakyamani_',
    url: 'https://x.com/zakyamani_',
  },
  tiktok: {
    label: '@mzakyyyy',
    url: 'https://www.tiktok.com/@mzakyyyy',
  },
  discord: {
    username: 'zakyamani',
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
    color: { dark: '#f97316', light: '#ea580c' },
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
    color: { dark: '#fb923c', light: '#c2410c' },
  },
  projects: {
    label: "What I've Built",
    shortLabel: 'Projects',
    tagline: 'Featured Works',
    color: { dark: '#c084fc', light: '#9333ea' },
  },
  honors: {
    label: 'Achievement',
    shortLabel: 'Achievement',
    tagline: 'Contests & Grants',
    color: { dark: '#facc15', light: '#ca8a04' },
  },
  skills: {
    label: 'Tech Stack',
    shortLabel: 'Tech Stack',
    tagline: 'Languages & Tools',
    color: { dark: '#2dd4bf', light: '#0d9488' },
  },
  contact: {
    label: 'Contact',
    shortLabel: 'Contact',
    tagline: 'Social & Contact',
    color: { dark: '#a1a1aa', light: '#52525b' },
  },
};

/** Subtle green shade variants for each Tech Stack subcategory branch. */
export const techCategoryColors: Record<string, { dark: string; light: string }> = {
  'tech-languages': { dark: '#4ade80', light: '#16a34a' }, // Bright green
  'tech-frontend': { dark: '#2dd4bf', light: '#0d9488' }, // Teal green
  'tech-backend': { dark: '#10b981', light: '#047857' }, // Emerald green
  'tech-databases': { dark: '#a3e635', light: '#65a30d' }, // Lime green
  'tech-tools': { dark: '#6ee7b7', light: '#15803d' }, // Mint / forest green
};

/** Resolves the display color for any graph node (respecting Tech Stack subcategory green shades). */
export function getNodeColor(
  node: { id: string; cluster: ClusterType; parentId?: string },
  theme: ThemeMode,
  accentHex?: string,
): string {
  if (node.cluster === 'root' && accentHex) return accentHex;
  if (node.cluster === 'skills') {
    const branchColor = techCategoryColors[node.id] ?? (node.parentId ? techCategoryColors[node.parentId] : undefined);
    if (branchColor) return branchColor[theme];
  }
  return clusterMeta[node.cluster].color[theme];
}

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
    background: '#090a0e',
    label: 'rgba(244, 244, 245, 0.95)',
    labelMuted: 'rgba(161, 161, 170, 0.88)',
    labelHalo: 'rgba(9, 10, 14, 0.88)',
    link: 'rgba(161, 161, 170, 0.24)',
    linkCross: 'rgba(249, 115, 22, 0.30)',
    linkDim: 'rgba(161, 161, 170, 0.05)',
    grid: 'rgba(244, 244, 245, 0.06)',
  },
  light: {
    background: '#d5d8df',
    label: 'rgba(24, 24, 27, 0.94)',
    labelMuted: 'rgba(63, 63, 70, 0.88)',
    labelHalo: 'rgba(228, 230, 235, 0.94)',
    link: 'rgba(63, 63, 70, 0.25)',
    linkCross: 'rgba(234, 88, 12, 0.26)',
    linkDim: 'rgba(63, 63, 70, 0.06)',
    grid: 'rgba(24, 24, 27, 0.06)',
  },
};
