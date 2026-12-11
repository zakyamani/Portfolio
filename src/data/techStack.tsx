import {
  siC,
  siCplusplus,
  siCss,
  siDocker,
  siExpress,
  siFastapi,
  siFigma,
  siGit,
  siGithub,
  siHaskell,
  siHtml5,
  siJavascript,
  siLatex,
  siNextdotjs,
  siNodedotjs,
  siPostgresql,
  siPython,
  siReact,
  siSupabase,
  siTailwindcss,
  siTypescript,
  siVercel,
  siVite,
  type SimpleIcon,
} from 'simple-icons';
import type { ThemeMode } from '../types/graph';

export interface TechItem {
  name: string;
  /** Optional graph node id to highlight on the background graph / open in 2D graph. */
  nodeId?: string;
  icon?: SimpleIcon;
  /** Custom SVG path/renderer for icons not in simple-icons (e.g. Neon DB, Java cup, SnapDeploy). */
  customIcon?: 'neon' | 'java' | 'snapdeploy';
  /** Brand color per theme; omit to inherit `currentColor`. */
  color?: Record<ThemeMode, string>;
}

export interface TechCategory {
  title: string;
  items: TechItem[];
}

export const TECH_STACK: TechCategory[] = [
  {
    title: 'Languages',
    items: [
      { name: 'C', nodeId: 'c-lang', icon: siC, color: { dark: '#A8B9CC', light: '#283593' } },
      { name: 'C++', nodeId: 'cpp', icon: siCplusplus, color: { dark: '#4F9DDE', light: '#00599C' } },
      { name: 'JavaScript', nodeId: 'javascript', icon: siJavascript, color: { dark: '#F7DF1E', light: '#B89600' } },
      { name: 'Java', nodeId: 'java', customIcon: 'java' },
      { name: 'TypeScript', nodeId: 'typescript', icon: siTypescript, color: { dark: '#3178C6', light: '#235A97' } },
      { name: 'Python', nodeId: 'python', icon: siPython, color: { dark: '#4B8BBE', light: '#306998' } },
      { name: 'Haskell', nodeId: 'haskell', icon: siHaskell, color: { dark: '#8F4E8B', light: '#5E5086' } },
    ],
  },
  {
    title: 'Frontend',
    items: [
      { name: 'Vite', nodeId: 'vite', icon: siVite, color: { dark: '#8A8FFF', light: '#646CFF' } },
      { name: 'Tailwind CSS', nodeId: 'tailwindcss', icon: siTailwindcss, color: { dark: '#38BDF8', light: '#0284C7' } },
      { name: 'HTML', nodeId: 'html', icon: siHtml5, color: { dark: '#E34F26', light: '#D1431B' } },
      { name: 'CSS', nodeId: 'css', icon: siCss, color: { dark: '#8B5CF6', light: '#663399' } },
      { name: 'Next.js', nodeId: 'nextjs', icon: siNextdotjs },
      { name: 'React', nodeId: 'react', icon: siReact, color: { dark: '#61DAFB', light: '#087EA4' } },
    ],
  },
  {
    title: 'Backend',
    items: [
      { name: 'Node.js', nodeId: 'nodejs', icon: siNodedotjs, color: { dark: '#68A063', light: '#3C873A' } },
      { name: 'Express.js', nodeId: 'expressjs', icon: siExpress },
    ],
  },
  {
    title: 'Databases',
    items: [
      { name: 'Neon DB', nodeId: 'neondb', customIcon: 'neon', color: { dark: '#00E599', light: '#059669' } },
      { name: 'Supabase', nodeId: 'supabase', icon: siSupabase, color: { dark: '#3ECF8E', light: '#059669' } },
      { name: 'PostgreSQL', nodeId: 'postgresql', icon: siPostgresql, color: { dark: '#6094D4', light: '#336791' } },
    ],
  },
  {
    title: 'Tools',
    items: [
      { name: 'Git', nodeId: 'git', icon: siGit, color: { dark: '#F05032', light: '#DE4C36' } },
      { name: 'GitHub', nodeId: 'github', icon: siGithub },
      { name: 'Docker', nodeId: 'docker', icon: siDocker, color: { dark: '#2496ED', light: '#0B74C4' } },
      { name: 'Figma', nodeId: 'figma', icon: siFigma, color: { dark: '#F24E1E', light: '#D93E14' } },
      { name: 'LaTeX', nodeId: 'latex', icon: siLatex, color: { dark: '#2DD4BF', light: '#008080' } },
    ],
  },
];

/** Additional tech items with logos used in project cards/modals without altering the main Tech Stack section. */
const EXTRA_TECH_ITEMS: TechItem[] = [
  { name: 'FastAPI', icon: siFastapi, color: { dark: '#00C7B7', light: '#009688' } },
  { name: 'Vercel', icon: siVercel },
  { name: 'SnapDeploy', customIcon: 'snapdeploy', color: { dark: '#38BDF8', light: '#0284C7' } },
];

export const TECH_ITEM_MAP = new Map<string, TechItem>(
  [...TECH_STACK.flatMap((cat) => cat.items), ...EXTRA_TECH_ITEMS].flatMap((item) => {
    const entries: [string, TechItem][] = [[item.name.toLowerCase(), item]];
    if (item.nodeId) entries.push([item.nodeId.toLowerCase(), item]);
    return entries;
  }),
);

/** Looks up a TechItem (with its brand logo) by name or graph nodeId. */
export function findTechItem(key: string): TechItem | undefined {
  return TECH_ITEM_MAP.get(key.toLowerCase());
}

/** Renders the brand logo SVG for a TechItem. */
export function TechLogo({
  item,
  theme,
  className = 'h-5 w-5 shrink-0',
}: {
  item: TechItem;
  theme: ThemeMode;
  className?: string;
}) {
  const fill = item.color ? item.color[theme] : 'currentColor';

  if (item.customIcon === 'java') {
    const steam = theme === 'dark' ? '#F89820' : '#E76F00';
    const cup = theme === 'dark' ? '#6BA5C9' : '#5382A1';
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true" className={className}>
        {/* Classic steaming Java cup waves */}
        <path
          d="M12.6 2.2c1.1 1.6-.9 2.7-.2 4.3.5 1.1 1.7 1.7 1 3.3"
          stroke={steam}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M9.6 4.1c1 1.3-.8 2.2-.2 3.5.4.9 1.3 1.4.8 2.6"
          stroke={steam}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Cup body & handle */}
        <path
          d="M6.2 12.2h9.2v2.4a4.6 4.6 0 0 1-9.2 0v-2.4Z"
          fill={cup}
          fillOpacity="0.22"
          stroke={cup}
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        <path
          d="M15.4 12.9h1.6a1.8 1.8 0 0 1 0 3.6h-1.8"
          stroke={cup}
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Saucer waves */}
        <path
          d="M4.5 19.6c3.8 1.3 10.2 1.3 14.5-.2"
          stroke={cup}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M6.8 21.6c2.7.7 7 .7 10-.1"
          stroke={steam}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (item.customIcon === 'neon') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true" className={className}>
        <path
          d="M5.2 2.5h13.6A2.7 2.7 0 0 1 21.5 5.2v12.2a1.6 1.6 0 0 1-2.85 1l-3.45-4.3v5.4a2 2 0 0 1-2 2H5.2a2.7 2.7 0 0 1-2.7-2.7V5.2a2.7 2.7 0 0 1 2.7-2.7Z"
          stroke={fill}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path d="M15.2 14.1V8.4a.9.9 0 0 0-.9-.9H8.6a.9.9 0 0 0-.9.9v7.4" stroke={fill} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (item.customIcon === 'snapdeploy') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true" className={className}>
        <rect x="2.5" y="2.5" width="19" height="19" rx="5" fill={fill} fillOpacity="0.16" stroke={fill} strokeWidth="1.75" />
        <path
          d="M13.2 5.8 7.8 13h4.1l-1.1 5.2 5.4-7.2h-4.1l1.1-5.2Z"
          fill={fill}
          stroke={fill}
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (!item.icon) return null;

  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill={fill} aria-hidden="true" className={className}>
      <path d={item.icon.path} />
    </svg>
  );
}
