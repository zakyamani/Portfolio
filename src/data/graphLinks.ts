import type { GraphLink } from '../types/graph';
import { graphNodes } from './graphNodes';

/**
 * Edges of the portfolio graph.
 *  - `hierarchy`: Root → Cluster and Cluster → Leaf (generated automatically from `graphNodes`).
 *  - `cross`: real-world relationships across categories & within the tech stack.
 */

const ROOT_ID = 'zaky-amani';

/** Root → Cluster, Cluster → Direct Child, and Category → Nested Leaf links. */
const hierarchyLinks: GraphLink[] = graphNodes.flatMap<GraphLink>((node) => {
  if (node.kind === 'cluster') return [{ source: ROOT_ID, target: node.id, type: 'hierarchy' }];
  if (node.kind === 'leaf') return [{ source: node.parentId ?? node.cluster, target: node.id, type: 'hierarchy' }];
  return [];
});

/** Helper to declare many cross links from one node. */
const connect = (from: string, targets: string[], label?: string): GraphLink[] =>
  targets.map((to) => ({ source: from, target: to, type: 'cross', label }));

const crossLinks: GraphLink[] = [
  // C++ is the language used in contests & CP staff work
  ...connect('cpp', ['icpc-2026', 'inc-2026', 'arkavidia-11', 'itb-ct', 'c-lang', 'codeforces'], 'C++'),
  ...connect('codeforces', ['icpc-2026', 'inc-2026'], 'Competitive Programming'),

  // Python, Git & GitHub ↔ hackathon and campus
  ...connect('python', ['borneo-hack', 'itb'], 'Python'),
  ...connect('github', ['borneo-hack', 'itb', 'git', 'contact-github'], 'GitHub'),
  ...connect('git', ['itb'], 'Git'),
  ...connect('latex', ['itb', 'impact-itb', 'itb-ct'], 'LaTeX'),

  // ITB ↔ scholarship, campus organisations & coursework languages
  ...connect(
    'itb',
    ['bakti-bca', 'arkavidia-11', 'impact-itb', 'bpa-steik', 'c-lang', 'java', 'haskell'],
    'Institut Teknologi Bandung',
  ),

  // High-school era achievements (2023–2024, during Jul 2022 – May 2025)
  ...connect('alkausar', ['osn-math', 'logika-ui', 'kmnr-19'], 'SMAS Insan Cendekia Al Kausar'),

  // Web & Fullstack Tech Stack relationships
  ...connect('typescript', ['javascript', 'react', 'nextjs', 'vite', 'nodejs'], 'TypeScript'),
  ...connect('javascript', ['html', 'nodejs', 'expressjs'], 'JavaScript'),
  ...connect('react', ['nextjs', 'vite', 'tailwindcss'], 'React'),
  ...connect('css', ['html', 'tailwindcss', 'figma'], 'CSS'),
  ...connect('nodejs', ['expressjs', 'docker'], 'Node.js'),
  ...connect('postgresql', ['neondb', 'supabase', 'expressjs', 'docker'], 'PostgreSQL'),
  ...connect('nextjs', ['supabase', 'neondb'], 'Next.js'),

  // Projects ↔ Tech Stack & Campus
  ...connect('kenali-wajahmu', ['react', 'typescript', 'vite', 'tailwindcss', 'python', 'docker', 'itb'], 'KenaliWajahmu!'),
  ...connect('personal-web', ['react', 'typescript', 'vite', 'tailwindcss', 'github'], 'Personal Web Portfolio'),
];

export const graphLinks: GraphLink[] = [...hierarchyLinks, ...crossLinks];

export { ROOT_ID };
