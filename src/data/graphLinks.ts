import type { GraphLink } from '../types/graph';
import { graphNodes } from './graphNodes';

/**
 * Edges of the portfolio graph.
 *  - `hierarchy`: Root → Cluster and Cluster → Leaf (generated automatically from `graphNodes`).
 *  - `cross`: real-world relationships across categories (maintained manually below).
 */

const ROOT_ID = 'zaky-amani';

/** Root → Cluster and Cluster → Leaf links. */
const hierarchyLinks: GraphLink[] = graphNodes.flatMap<GraphLink>((node) => {
  if (node.kind === 'cluster') return [{ source: ROOT_ID, target: node.id, type: 'hierarchy' }];
  if (node.kind === 'leaf') return [{ source: node.cluster, target: node.id, type: 'hierarchy' }];
  return [];
});

/** Helper to declare many cross links from one node. */
const connect = (from: string, targets: string[], label?: string): GraphLink[] =>
  targets.map((to) => ({ source: from, target: to, type: 'cross', label }));

const crossLinks: GraphLink[] = [
  // Competitive Programming ↔ C++, ICPC, INC, ARKAVIDIA, CT Problemsetter
  ...connect(
    'competitive-programming',
    ['cpp', 'icpc-2026', 'inc-2026', 'arkavidia-11', 'itb-ct'],
    'Competitive Programming',
  ),

  // C++ is the language used in contests & CP staff work
  ...connect('cpp', ['icpc-2026', 'inc-2026', 'arkavidia-11'], 'C++'),

  // Mathematics ↔ teaching, problem setting, and olympiads
  ...connect(
    'mathematics',
    ['impact-itb', 'bpa-steik', 'astar-courses', 'iup-tutor', 'osn-math', 'logika-ui', 'kmnr-19'],
    'Mathematics',
  ),

  // Python & GitHub ↔ hackathon and campus
  ...connect('python', ['borneo-hack', 'itb'], 'Python'),
  ...connect('github', ['borneo-hack', 'itb'], 'GitHub'),

  // ITB ↔ scholarship, GPA, campus organisations
  ...connect('itb', ['bakti-bca', 'gpa', 'arkavidia-11', 'impact-itb', 'bpa-steik'], 'Institut Teknologi Bandung'),

  // High-school era achievements (2023–2024, during Jul 2022 – May 2025)
  ...connect('alkausar', ['osn-math', 'logika-ui', 'kmnr-19'], 'SMAS Insan Cendekia Al Kausar'),
];

export const graphLinks: GraphLink[] = [...hierarchyLinks, ...crossLinks];

export { ROOT_ID };
