import {
  siC,
  siCplusplus,
  siCss,
  siDocker,
  siExpress,
  siFigma,
  siGit,
  siGithub,
  siHaskell,
  siHtml5,
  siJavascript,
  siLatex,
  siNextdotjs,
  siNodedotjs,
  siOpenjdk,
  siPostgresql,
  siPython,
  siReact,
  siSupabase,
  siTailwindcss,
  siTypescript,
  siVite,
  type SimpleIcon,
} from 'simple-icons';
import type { ThemeMode } from '../types/graph';

export interface TechItem {
  name: string;
  /** Optional graph node id to highlight on the background graph / open in 2D graph. */
  nodeId?: string;
  icon?: SimpleIcon;
  /** Custom SVG path/renderer for icons not in simple-icons (e.g. Neon DB). */
  customIcon?: 'neon';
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
      { name: 'Java', nodeId: 'java', icon: siOpenjdk, color: { dark: '#F89820', light: '#C86D00' } },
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

/** Renders the brand logo SVG for a TechItem. */
export function TechLogo({ item, theme }: { item: TechItem; theme: ThemeMode }) {
  const fill = item.color ? item.color[theme] : 'currentColor';

  if (item.customIcon === 'neon') {
    return (
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        aria-hidden="true"
        className="h-4 w-4 shrink-0"
      >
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

  if (!item.icon) return null;

  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill={fill}
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
    >
      <path d={item.icon.path} />
    </svg>
  );
}
