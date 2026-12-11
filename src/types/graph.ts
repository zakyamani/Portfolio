/**
 * Core type definitions for the portfolio knowledge graph.
 */

/** The six main categories, plus the special root cluster. */
export type ClusterType = 'root' | 'education' | 'experience' | 'projects' | 'honors' | 'skills' | 'contact';

/** Hierarchy level of a node inside the graph. */
export type NodeKind = 'root' | 'cluster' | 'leaf';

/** Relation type of an edge. */
export type LinkType = 'hierarchy' | 'cross';

export interface GraphNode {
  /** Unique, URL-safe identifier (e.g. `icpc-2026`). */
  id: string;
  /** Full display label. */
  label: string;
  /** Optional compact label rendered on the canvas. */
  shortLabel?: string;
  cluster: ClusterType;
  kind: NodeKind;
  /** Optional parent node id for nested branches (defaults to `cluster` for leaf nodes). */
  parentId?: string;
  /** Role, award, or one-line headline shown below the title. */
  subtitle?: string;
  /** Optional explicit role (e.g. `Backend and DevOps` for project cards/details). */
  role?: string;
  /** Organisation / institution related to the node. */
  organization?: string;
  /** Human readable period, e.g. `August 2025 – Present`. */
  period?: string;
  location?: string;
  /** Bullet points shown in the detail drawer. */
  description?: string[];
  /** Extra search keywords for the command palette. */
  keywords?: string[];
  /** Optional tech/topic tags (e.g. for project cards). */
  tags?: string[];
  /** Optional tech stack identifiers/names resolved against TECH_STACK to render brand logos. */
  techStack?: string[];
  /** Optional preview image path relative to Vite's BASE_URL (e.g. `projects/kenaliwajahmu.jpg`). */
  image?: string;
  /** Optional gallery images for detail modal / drawer (paths relative to Vite's BASE_URL). */
  gallery?: { src: string; caption?: string }[];
  /** Optional external link (e.g. LinkedIn or live project URL). */
  url?: string;

  // ---- Runtime fields injected by the force simulation ----
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number;
  fy?: number;
}

export interface GraphLink {
  /** Node id (string) before simulation; mutated to a node object at runtime. */
  source: string | GraphNode;
  target: string | GraphNode;
  type: LinkType;
  /** Optional short description of why the two nodes are related. */
  label?: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

/** Cluster filter options available in the bottom-left controls. */
export type ClusterFilter = 'all' | Exclude<ClusterType, 'root'>;

export type ThemeMode = 'dark' | 'light';

export type ViewMode = 'graph' | 'classic';
