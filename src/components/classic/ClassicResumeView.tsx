import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { forceCollide, forceLink, forceManyBody, forceSimulation } from 'd3-force';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Mail,
  MapPin,
  Network,
  Pin,
  Printer,
  Route,
  X,
} from 'lucide-react';
import { graphLinks } from '../../data/graphLinks';
import { graphNodes } from '../../data/graphNodes';
import { profile } from '../../data/profileMeta';
import type { ClusterType, GraphLink, GraphNode, LinkType, ThemeMode } from '../../types/graph';
import {
  createGraphData,
  edgeKey,
  endpointId,
  groupByCluster,
  indexNodes,
  type AdjacencyList,
} from '../../utils/graphHelpers';
import { LinkedInIcon } from '../ui/BrandIcons';
import { cvHref } from '../hud/TopNavbar';

interface ClassicResumeViewProps {
  theme: ThemeMode;
  adj: AdjacencyList;
  degrees: Map<string, number>;
  /** Switch to the 2D graph view and focus a specific node. */
  onOpenInGraph: (id: string) => void;
  /** Switch to the 2D graph view (full overview). */
  onExploreGraph: () => void;
  /** Open the BFS Shortest Path Finder modal. */
  onOpenPathFinder: (fromId?: string) => void;
}

interface PositionedNode {
  node: GraphNode;
  x: number;
  y: number;
  r: number;
}

interface PositionedEdge {
  key: string;
  sourceId: string;
  targetId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  type: LinkType;
}

const BG_W = 1440;
const BG_H = 920;

/**
 * Deterministically computes a wide, airy force-directed graph layout across the full viewport
 * to serve as a delicate architectural graph watermark behind the Classic CV.
 */
function computeBackdropTopology(degrees: Map<string, number>): {
  nodes: PositionedNode[];
  edges: PositionedEdge[];
} {
  const { nodes: simNodes, links: simLinks } = createGraphData(graphNodes, graphLinks);
  const byId = new Map(simNodes.map((n) => [n.id, n]));

  const sim = forceSimulation<GraphNode>(simNodes)
    .force(
      'link',
      forceLink<GraphNode, GraphLink>(simLinks)
        .id((d) => d.id)
        .distance((l) => {
          if (l.type === 'cross') return 185;
          const src = typeof l.source === 'object' ? l.source : byId.get(String(l.source));
          return src?.kind === 'root' ? 175 : 95;
        })
        .strength((l) => (l.type === 'cross' ? 0.07 : 0.62)),
    )
    .force(
      'charge',
      forceManyBody<GraphNode>()
        .strength((n) => (n.kind === 'root' ? -980 : n.kind === 'cluster' ? -520 : -220))
        .distanceMax(720),
    )
    .force(
      'collide',
      forceCollide<GraphNode>((n) => (n.kind === 'root' ? 32 : n.kind === 'cluster' ? 24 : 16)).strength(0.9),
    )
    .stop();

  for (let i = 0; i < 220; i++) sim.tick();

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of simNodes) {
    const x = n.x ?? 0;
    const y = n.y ?? 0;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const padX = 76;
  const padY = 82;
  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);
  const projectX = (x: number) => padX + ((x - minX) / spanX) * (BG_W - padX * 2);
  const projectY = (y: number) => padY + ((y - minY) / spanY) * (BG_H - padY * 2);

  const posMap = new Map<string, { x: number; y: number }>();
  const nodes: PositionedNode[] = simNodes.map((node) => {
    const x = projectX(node.x ?? 0);
    const y = projectY(node.y ?? 0);
    posMap.set(node.id, { x, y });
    const deg = degrees.get(node.id) ?? 1;
    const r =
      node.kind === 'root'
        ? 5.5
        : node.kind === 'cluster'
          ? 4.2
          : 2.3 + Math.min(2.4, Math.sqrt(Math.max(deg - 1, 0)) * 0.7);
    return { node, x, y, r };
  });

  const edges: PositionedEdge[] = simLinks.flatMap((l) => {
    const sId = endpointId(l.source);
    const tId = endpointId(l.target);
    const s = posMap.get(sId);
    const t = posMap.get(tId);
    if (!s || !t) return [];
    return [
      {
        key: `${edgeKey(sId, tId)}-${l.type}`,
        sourceId: sId,
        targetId: tId,
        x1: s.x,
        y1: s.y,
        x2: t.x,
        y2: t.y,
        type: l.type,
      },
    ];
  });

  return { nodes, edges };
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }
}

/** Precision architectural `+` tick placed at structural grid intersections. */
function Crosshair({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 9 9"
      aria-hidden="true"
      className={`no-print pointer-events-none absolute z-10 h-[9px] w-[9px] text-zinc-400/70 dark:text-zinc-700 ${className}`}
    >
      <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** Vertex indicator mounted on the left topological spine of CV sections. */
function SpineVertex({ active, connected }: { active: boolean; connected: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`no-print absolute -left-[25px] top-[7px] flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-all ${
        active
          ? 'scale-110 border-brand-500 bg-brand-500 shadow-[0_0_0_3px_rgba(249,115,22,0.2)]'
          : connected
            ? 'border-brand-500 bg-[#e8eaef] dark:bg-[#0c0e13]'
            : 'border-zinc-400/80 bg-[#e8eaef] dark:border-zinc-700 dark:bg-[#0c0e13]'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full transition-colors ${
          active ? 'bg-white' : connected ? 'bg-brand-500' : 'bg-zinc-400 dark:bg-zinc-600'
        }`}
      />
    </span>
  );
}

/** Architectural section header modeled as a named subgraph cluster. */
function SubgraphHeader({
  id,
  index,
  title,
  vertexCount,
}: {
  id: string;
  index: string;
  title: string;
  vertexCount: number;
}) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4 border-b border-zinc-300/80 pb-3 dark:border-white/[0.08]">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-5 items-center rounded border border-brand-500/30 bg-brand-500/10 px-1.5 font-mono text-[11px] font-semibold text-brand-700 dark:text-brand-400">
          {index}
        </span>
        <h2 id={id} className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-900 dark:text-zinc-100">
          {title}
        </h2>
      </div>
      <span className="no-print font-mono text-[11px] text-zinc-500 dark:text-zinc-500">
        subgraph · {vertexCount} {vertexCount === 1 ? 'vertex' : 'vertices'}
      </span>
    </div>
  );
}

/** Clickable cross-category edge tokens computed directly from the graph adjacency list. */
function CrossEdgeRow({
  nodeId,
  neighbors,
  activeId,
  onFocusLocal,
  onHover,
  onOpenInGraph,
}: {
  nodeId: string;
  neighbors: GraphNode[];
  activeId: string | null;
  onFocusLocal: (id: string) => void;
  onHover: (id: string | null) => void;
  onOpenInGraph: (id: string) => void;
}) {
  return (
    <div className="no-print mt-2.5 flex flex-wrap items-center gap-1.5">
      {neighbors.map((nb) => {
        const highlighted = activeId === nb.id;
        return (
          <button
            key={nb.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onFocusLocal(nb.id);
            }}
            onMouseEnter={() => onHover(nb.id)}
            onMouseLeave={() => onHover(nodeId)}
            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] transition-colors ${
              highlighted
                ? 'border-brand-500/60 bg-brand-500/15 text-brand-700 dark:text-brand-300'
                : 'border-zinc-300/85 bg-[#eceef2]/75 text-zinc-700 hover:border-brand-500/45 hover:text-brand-700 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-zinc-400 dark:hover:border-brand-500/40 dark:hover:text-brand-300'
            }`}
            title={`Jump to connected node: ${nb.label}`}
          >
            <span className="text-brand-600 dark:text-brand-500" aria-hidden="true">
              ⊶
            </span>
            {nb.shortLabel ?? nb.label}
          </button>
        );
      })}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenInGraph(nodeId);
        }}
        className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[11px] text-zinc-500 transition-colors hover:bg-brand-500/10 hover:text-brand-700 dark:text-zinc-500 dark:hover:text-brand-400"
        title={`Inspect ${nodeId} in interactive 2D graph`}
      >
        graph
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * Ultra-subtle, thin full-viewport Knowledge Graph background behind the Classic CV.
 * Calibrated to low contrast (~6-10% opacity) so text and UI controls remain effortless to read.
 */
function ClassicGraphBackdrop({
  topology,
  activeId,
  activeNeighbors,
  dark,
}: {
  topology: { nodes: PositionedNode[]; edges: PositionedEdge[] };
  activeId: string | null;
  activeNeighbors: Set<string> | null;
  dark: boolean;
}) {
  const baseEdge = dark ? 'rgba(244, 244, 245, 0.06)' : 'rgba(24, 24, 27, 0.065)';
  const crossEdge = dark ? 'rgba(249, 115, 22, 0.085)' : 'rgba(234, 88, 12, 0.095)';
  const activeEdge = dark ? 'rgba(249, 115, 22, 0.19)' : 'rgba(234, 88, 12, 0.21)';
  const baseNode = dark ? 'rgba(244, 244, 245, 0.11)' : 'rgba(24, 24, 27, 0.12)';
  const hubRing = dark ? 'rgba(249, 115, 22, 0.12)' : 'rgba(234, 88, 12, 0.14)';
  const activeNode = dark ? 'rgba(249, 115, 22, 0.28)' : 'rgba(234, 88, 12, 0.30)';

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <svg
        viewBox={`0 0 ${BG_W} ${BG_H}`}
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        {topology.edges.map((e) => {
          const incident = activeId !== null && (e.sourceId === activeId || e.targetId === activeId);
          return (
            <line
              key={e.key}
              x1={e.x1}
              y1={e.y1}
              x2={e.x2}
              y2={e.y2}
              stroke={incident ? activeEdge : e.type === 'cross' ? crossEdge : baseEdge}
              strokeWidth={incident ? 1.15 : 0.85}
              strokeDasharray={e.type === 'cross' ? '3.5 4' : undefined}
            />
          );
        })}

        {topology.nodes.map(({ node, x, y, r }) => {
          const isAct = activeId === node.id;
          const isNb = activeNeighbors ? activeNeighbors.has(node.id) : false;
          const isHub = node.kind === 'root' || node.kind === 'cluster';

          return (
            <g key={node.id}>
              {(isHub || isAct) && (
                <circle
                  cx={x}
                  cy={y}
                  r={isAct ? r + 7 : r + 4.5}
                  fill="none"
                  stroke={isAct ? activeNode : hubRing}
                  strokeWidth={0.85}
                />
              )}
              <circle
                cx={x}
                cy={y}
                r={isAct ? r + 1 : r}
                fill={isAct || (activeId !== null && isNb) ? activeNode : baseNode}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Graph-Engineered Modern Classic CV.
 * Structured for instant recruiter readability over a delicate ambient knowledge-graph backdrop.
 */
export default function ClassicResumeView({
  theme,
  adj,
  degrees,
  onOpenInGraph,
  onExploreGraph,
  onOpenPathFinder,
}: ClassicResumeViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeId = hoveredId ?? pinnedId;
  const nodeById = useMemo(() => indexNodes(graphNodes), []);
  const groups = useMemo(() => groupByCluster(graphNodes), []);
  const backdropTopology = useMemo(() => computeBackdropTopology(degrees), [degrees]);

  const activeNeighbors = useMemo(() => {
    if (!activeId) return null;
    const set = new Set<string>([activeId]);
    adj.get(activeId)?.forEach((_, nb) => set.add(nb));
    return set;
  }, [activeId, adj]);

  const crossNeighborsOf = useCallback(
    (id: string): GraphNode[] => {
      const entries = adj.get(id);
      if (!entries) return [];
      const list: GraphNode[] = [];
      entries.forEach((linkType, nbId) => {
        if (linkType !== 'cross') return;
        const nb = nodeById.get(nbId);
        if (nb) list.push(nb);
      });
      return list;
    },
    [adj, nodeById],
  );

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  /** Scrolls smoothly to a node inside the Classic CV and pins its adjacency highlight. */
  const focusLocalNode = useCallback((id: string) => {
    setPinnedId((prev) => (prev === id ? null : id));
    const domTargetId =
      id === 'gpa'
        ? 'cv-node-itb'
        : id === 'zaky-amani' || id === 'contact' || id === 'email' || id === 'linkedin'
          ? 'cv-hero'
          : ['education', 'experience', 'honors', 'skills'].includes(id)
            ? `sec-${id}`
            : `cv-node-${id}`;

    const el = document.getElementById(domTargetId);
    el?.scrollIntoView({ behavior: 'smooth', block: domTargetId.startsWith('sec-') ? 'start' : 'center' });
  }, []);

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const leaves = (c: ClusterType) => groups[c].filter((n) => n.kind === 'leaf');
  const education = leaves('education').filter((n) => n.id !== 'gpa');
  const experience = leaves('experience');
  const honors = leaves('honors');
  const skills = leaves('skills');
  const coreDomains = skills.filter((n) => n.subtitle?.startsWith('Core Interest'));
  const techStack = skills.filter((n) => n.subtitle === 'Programming Language' || n.subtitle === 'Tools');
  const spokenLanguages = skills.filter((n) => n.id === 'english');

  const inspectedId = activeId ?? 'competitive-programming';
  const inspectedNode = nodeById.get(inspectedId) ?? graphNodes[0];
  const inspectedDegree = degrees.get(inspectedNode.id) ?? 0;
  const inspectedNeighbors = useMemo(() => {
    const entries = [...(adj.get(inspectedNode.id)?.entries() ?? [])];
    return entries
      .map(([id, type]) => ({ node: nodeById.get(id)!, type }))
      .filter((x) => Boolean(x.node))
      .sort((a, b) => (a.type === b.type ? a.node.label.localeCompare(b.node.label) : a.type === 'cross' ? -1 : 1));
  }, [adj, inspectedNode.id, nodeById]);

  const dark = theme === 'dark';

  const isHighlighted = (id: string) => activeId === id;
  const isConnected = (id: string) => Boolean(activeId && activeId !== id && activeNeighbors?.has(id));

  const METRICS = [
    { index: '01', label: 'CUMULATIVE GPA', value: '3.90', unit: '/ 4.00', sub: 'B.Sc. Informatics @ ITB', nodeId: 'itb' },
    { index: '02', label: 'ICPC REGIONAL', value: '#7', unit: 'National', sub: '30th · Asia Jakarta 2026', nodeId: 'icpc-2026' },
    { index: '03', label: 'INC NATIONAL', value: '#21', unit: 'Overall', sub: 'Indonesia National Contest', nodeId: 'inc-2026' },
    { index: '04', label: 'MERIT GRANT', value: 'BCA', unit: 'Scholar', sub: 'Bakti BCA Awardee', nodeId: 'bakti-bca' },
  ] as const;

  return (
    <div ref={scrollRef} className="cv-grid-surface scrollbar-thin relative h-full overflow-y-auto">
      {/* Subtle full-screen knowledge-graph background */}
      <ClassicGraphBackdrop
        topology={backdropTopology}
        activeId={activeId}
        activeNeighbors={activeNeighbors}
        dark={dark}
      />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 print:max-w-none print:p-0">
        <div className="relative border-x border-b border-zinc-300/85 bg-[#eceef2]/45 dark:border-white/[0.08] dark:bg-[#0c0e13]/50 print:border-0 print:bg-white">
          <Crosshair className="-bottom-[5px] -left-[5px]" />
          <Crosshair className="-bottom-[5px] -right-[5px]" />

          {/* ───────────────────────────── EDITORIAL HERO ───────────────────────────── */}
          <section
            id="cv-hero"
            className="relative border-b border-zinc-300/85 p-6 sm:p-9 lg:p-10 dark:border-white/[0.08] print:border-b print:p-0 print:pb-5"
          >
            <Crosshair className="-bottom-[5px] -left-[5px]" />
            <Crosshair className="-bottom-[5px] -right-[5px]" />

            <h1 className="text-3xl font-bold tracking-[-0.03em] text-zinc-950 sm:text-4xl lg:text-[2.6rem] lg:leading-[1.1] dark:text-zinc-50">
              {profile.name}
            </h1>

            <p className="mt-2.5 text-sm font-medium text-zinc-700 sm:text-base dark:text-zinc-300">
              Informatics Engineering @ Institut Teknologi Bandung
              <span className="mx-2 text-brand-600 dark:text-brand-500" aria-hidden="true">
                /
              </span>
              Competitive Programmer &amp; Problem Setter
            </p>

            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-700 dark:text-zinc-400">
              {profile.summary}
            </p>

            {/* Print-only clean contact line */}
            <p className="mt-2 hidden text-xs text-zinc-700 print:block">
              {profile.email} · {profile.linkedin.label} · {profile.location}
            </p>

            {/* Interactive Action & Contact Bar */}
            <div className="no-print mt-6 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExploreGraph}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-500"
              >
                <Network className="h-3.5 w-3.5" aria-hidden="true" />
                Explore 2D Graph
                <ArrowUpRight className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onOpenPathFinder()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300/90 bg-[#eceef2]/80 px-3 text-xs font-medium text-zinc-800 transition-colors hover:border-brand-500/50 hover:text-brand-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:border-brand-500/40 dark:hover:text-brand-400"
              >
                <Route className="h-3.5 w-3.5 text-brand-600 dark:text-brand-500" aria-hidden="true" />
                BFS Path Finder
              </button>

              <button
                type="button"
                onClick={async () => setCopied(await copyToClipboard(profile.email))}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-300/90 bg-[#eceef2]/80 px-3 font-mono text-xs text-zinc-800 transition-colors hover:border-zinc-400 dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-300 dark:hover:border-white/20"
                aria-label="Copy email address"
                title="Click to copy email"
              >
                <Mail className="h-3.5 w-3.5 text-brand-600 dark:text-brand-500" aria-hidden="true" />
                <span>{profile.email}</span>
                <span className="inline-flex items-center gap-1 rounded bg-zinc-300/60 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700 dark:bg-white/[0.07] dark:text-zinc-300">
                  {copied ? <Check className="h-3 w-3 text-brand-600 dark:text-brand-500" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </span>
              </button>

              <a
                href={profile.linkedin.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300/90 bg-[#eceef2]/80 px-3 text-xs font-medium text-zinc-800 transition-colors hover:border-brand-500/50 hover:text-brand-700 dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-300 dark:hover:text-brand-400"
              >
                <LinkedInIcon className="h-3.5 w-3.5 text-brand-600 dark:text-brand-500" />
                LinkedIn
                <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>

              <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300/80 bg-[#eceef2]/55 px-3 text-xs text-zinc-700 dark:border-white/[0.08] dark:bg-white/[0.015] dark:text-zinc-400">
                <MapPin className="h-3.5 w-3.5 text-brand-600 dark:text-brand-500" aria-hidden="true" />
                {profile.location}
              </span>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300/90 bg-[#eceef2]/80 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-400 dark:hover:text-white"
                title="Print clean resume"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Print</span>
              </button>
            </div>
          </section>

          {/* ───────────────────────────── 4-CELL TELEMETRY METRICS STRIP ───────────────────────────── */}
          <section
            aria-label="Key highlights"
            className="no-print relative grid grid-cols-2 divide-x divide-y divide-zinc-300/85 border-b border-zinc-300/85 sm:grid-cols-4 sm:divide-y-0 dark:divide-white/[0.08] dark:border-white/[0.08]"
          >
            {METRICS.map((m) => {
              const active = isHighlighted(m.nodeId);
              const connected = isConnected(m.nodeId);
              return (
                <button
                  key={m.index}
                  type="button"
                  onMouseEnter={() => setHoveredId(m.nodeId)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => focusLocalNode(m.nodeId)}
                  className={`group px-5 py-4 text-left transition-colors sm:px-6 ${
                    active
                      ? 'bg-brand-500/[0.08]'
                      : connected
                        ? 'bg-brand-500/[0.04]'
                        : 'hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] tracking-wider text-zinc-500 dark:text-zinc-500">
                    <span>
                      <span className="font-semibold text-brand-600 dark:text-brand-500">{m.index}</span> / {m.label}
                    </span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition-colors ${
                        active || connected
                          ? 'bg-brand-500'
                          : 'bg-zinc-400/80 group-hover:bg-brand-500 dark:bg-zinc-700'
                      }`}
                    />
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <span className="font-mono text-2xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                      {m.value}
                    </span>
                    <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">{m.unit}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-zinc-600 dark:text-zinc-400">{m.sub}</p>
                </button>
              );
            })}
          </section>

          {/* ───────────────────────────── MAIN TWO-COLUMN DOSSIER BODY ───────────────────────────── */}
          <div className="grid lg:grid-cols-[236px_1fr] print:block">
            {/* Left Sticky Subgraph Index & Live Adjacency Inspector */}
            <aside className="no-print hidden border-r border-zinc-300/85 lg:block dark:border-white/[0.08]">
              <div className="sticky top-14 divide-y divide-zinc-300/85 dark:divide-white/[0.08]">
                {/* Subgraph Jump Navigation */}
                <nav aria-label="Resume sections" className="p-5">
                  <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-500">
                    Subgraph Index
                  </p>
                  <ul className="relative space-y-1 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-zinc-300 dark:before:bg-white/10">
                    {[
                      { id: 'sec-education', code: '01', label: 'Education', count: education.length },
                      { id: 'sec-experience', code: '02', label: 'Experience', count: experience.length },
                      { id: 'sec-honors', code: '03', label: 'Honors & Awards', count: honors.length },
                      { id: 'sec-skills', code: '04', label: 'Skills & Domains', count: skills.length },
                    ].map((s) => (
                      <li key={s.id} className="relative pl-5">
                        <span className="absolute left-[4px] top-2.5 h-[7px] w-[7px] rounded-full border border-zinc-400 bg-[#e8eaef] dark:border-zinc-600 dark:bg-[#0c0e13]" />
                        <button
                          type="button"
                          onClick={() => scrollToSection(s.id)}
                          className="flex w-full items-center justify-between rounded py-1 text-left text-xs font-medium text-zinc-700 transition-colors hover:text-brand-700 dark:text-zinc-400 dark:hover:text-brand-400"
                        >
                          <span>{s.label}</span>
                          <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-500">[{s.count}]</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>

                {/* Live Adjacency Inspector */}
                <div className="p-5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-500">
                      Node Inspector
                    </span>
                    {pinnedId && (
                      <button
                        type="button"
                        onClick={() => setPinnedId(null)}
                        className="inline-flex items-center gap-1 rounded bg-brand-500/15 px-1.5 py-0.5 font-mono text-[10px] text-brand-700 dark:text-brand-400"
                        title="Clear pinned selection"
                      >
                        {inspectedNode.id === pinnedId ? (
                          <>
                            <Pin className="h-2.5 w-2.5" />
                            pinned
                          </>
                        ) : (
                          <>
                            <X className="h-2.5 w-2.5" />
                            unpin
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="rounded-lg border border-zinc-300/85 bg-[#eceef2]/70 p-3 dark:border-white/[0.08] dark:bg-[#090a0e]/55">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10px] text-brand-700 dark:text-brand-400">
                      <span className="break-words leading-snug">v:{inspectedNode.id}</span>
                      <span className="shrink-0 rounded border border-brand-500/30 bg-brand-500/10 px-1.5 py-0.5 leading-none">
                        deg({inspectedDegree})
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {inspectedNode.label}
                    </p>
                    {inspectedNode.subtitle && (
                      <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">{inspectedNode.subtitle}</p>
                    )}

                    <div className="mt-3 border-t border-zinc-300/80 pt-2.5 dark:border-white/[0.07]">
                      <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-500">
                        Adjacent Edges ({inspectedNeighbors.length})
                      </p>
                      <ul className="max-h-44 space-y-1 overflow-y-auto pr-1 scrollbar-thin">
                        {inspectedNeighbors.map(({ node: nb, type }) => (
                          <li key={nb.id}>
                            <button
                              type="button"
                              onClick={() => focusLocalNode(nb.id)}
                              className="flex w-full items-center justify-between gap-1.5 rounded px-1 py-0.5 text-left font-mono text-[11px] text-zinc-700 transition-colors hover:bg-brand-500/10 hover:text-brand-700 dark:text-zinc-400 dark:hover:text-brand-300"
                            >
                              <span className="truncate">
                                <span className={type === 'cross' ? 'text-brand-600 dark:text-brand-500' : 'text-zinc-500'}>
                                  {type === 'cross' ? '⊶ ' : '─ '}
                                </span>
                                {nb.shortLabel ?? nb.label}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenInGraph(inspectedNode.id)}
                      className="mt-3 flex h-7 w-full items-center justify-center gap-1 rounded border border-zinc-300/90 bg-[#f1f3f6]/85 font-mono text-[11px] font-medium text-zinc-800 transition-colors hover:border-brand-500/50 hover:text-brand-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-brand-400"
                    >
                      Focus in 2D Graph
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>

                  <a
                    href={cvHref}
                    download={profile.cvFileName}
                    className="mt-3 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-300/85 bg-[#eceef2]/55 text-xs font-medium text-zinc-700 transition-colors hover:border-brand-500/45 hover:text-brand-700 dark:border-white/[0.08] dark:bg-transparent dark:text-zinc-400 dark:hover:text-brand-400"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download PDF Resume
                  </a>
                </div>
              </div>
            </aside>

            {/* Right Main Dossier Sections */}
            <div className="divide-y divide-zinc-300/85 dark:divide-white/[0.08] print:divide-y-0">
              {/* ── 01. EDUCATION ── */}
              <section aria-labelledby="sec-education" className="p-6 sm:p-9 print:px-0 print:py-4">
                <SubgraphHeader id="sec-education" index="01" title="Education" vertexCount={education.length} />

                <div className="relative ml-2 space-y-6 border-l border-zinc-300/90 pl-6 dark:border-white/10 print:ml-0 print:space-y-3 print:border-0 print:pl-0">
                  {education.map((node) => {
                    const active = isHighlighted(node.id);
                    const connected = isConnected(node.id);
                    const cross = crossNeighborsOf(node.id).filter((n) => n.id !== 'gpa');
                    return (
                      <article
                        key={node.id}
                        id={`cv-node-${node.id}`}
                        onMouseEnter={() => setHoveredId(node.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        onClick={() => setPinnedId((p) => (p === node.id ? null : node.id))}
                        className={`relative -mx-3 cursor-pointer rounded-lg px-3 py-2 transition-colors print:mx-0 print:p-0 ${
                          active
                            ? 'bg-brand-500/[0.08]'
                            : connected
                              ? 'bg-brand-500/[0.04]'
                              : 'hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        <SpineVertex active={active} connected={connected} />

                        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                          <div>
                            <h3 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-100">
                              {node.label}
                            </h3>
                            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{node.subtitle}</p>
                          </div>
                          <div className="shrink-0 font-mono text-xs text-zinc-600 sm:text-right dark:text-zinc-400">
                            {node.period && <p>{node.period}</p>}
                            {node.location && <p className="text-[11px] text-zinc-500 dark:text-zinc-500">{node.location}</p>}
                          </div>
                        </div>

                        {node.description && (
                          <ul className="mt-2 space-y-1 text-sm text-zinc-700 dark:text-zinc-400">
                            {node.description.map((d) => (
                              <li key={d} className="flex gap-2">
                                <span className="font-mono text-brand-600 dark:text-brand-500" aria-hidden="true">
                                  –
                                </span>
                                <span>{d}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <CrossEdgeRow
                          nodeId={node.id}
                          neighbors={cross}
                          activeId={activeId}
                          onFocusLocal={focusLocalNode}
                          onHover={setHoveredId}
                          onOpenInGraph={onOpenInGraph}
                        />
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* ── 02. EXPERIENCE ── */}
              <section aria-labelledby="sec-experience" className="p-6 sm:p-9 print:px-0 print:py-4">
                <SubgraphHeader id="sec-experience" index="02" title="Experience" vertexCount={experience.length} />

                <div className="relative ml-2 space-y-6 border-l border-zinc-300/90 pl-6 dark:border-white/10 print:ml-0 print:space-y-3 print:border-0 print:pl-0">
                  {experience.map((node) => {
                    const active = isHighlighted(node.id);
                    const connected = isConnected(node.id);
                    const cross = crossNeighborsOf(node.id);
                    const orgTitle = node.organization ?? node.label;

                    return (
                      <article
                        key={node.id}
                        id={`cv-node-${node.id}`}
                        onMouseEnter={() => setHoveredId(node.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        onClick={() => setPinnedId((p) => (p === node.id ? null : node.id))}
                        className={`relative -mx-3 cursor-pointer rounded-lg px-3 py-2 transition-colors print:mx-0 print:p-0 ${
                          active
                            ? 'bg-brand-500/[0.08]'
                            : connected
                              ? 'bg-brand-500/[0.04]'
                              : 'hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        <SpineVertex active={active} connected={connected} />

                        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                            <h3 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-100">
                              {node.subtitle ?? node.label}
                            </h3>
                            <span className="font-mono text-xs text-brand-700 dark:text-brand-400">@ {orgTitle}</span>
                          </div>
                          <div className="shrink-0 font-mono text-xs text-zinc-600 sm:text-right dark:text-zinc-400">
                            {node.period && <p>{node.period}</p>}
                            {node.location && <p className="text-[11px] text-zinc-500 dark:text-zinc-500">{node.location}</p>}
                          </div>
                        </div>

                        {node.description && (
                          <ul className="mt-2 space-y-1 text-sm leading-relaxed text-zinc-700 dark:text-zinc-400">
                            {node.description.map((d) => (
                              <li key={d} className="flex gap-2">
                                <span className="font-mono text-brand-600 dark:text-brand-500" aria-hidden="true">
                                  –
                                </span>
                                <span>{d}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <CrossEdgeRow
                          nodeId={node.id}
                          neighbors={cross}
                          activeId={activeId}
                          onFocusLocal={focusLocalNode}
                          onHover={setHoveredId}
                          onOpenInGraph={onOpenInGraph}
                        />
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* ── 03. HONORS & AWARDS ── */}
              <section aria-labelledby="sec-honors" className="p-6 sm:p-9 print:px-0 print:py-4">
                <SubgraphHeader id="sec-honors" index="03" title="Honors & Awards" vertexCount={honors.length} />

                <ul className="relative ml-2 space-y-2 border-l border-zinc-300/90 pl-6 dark:border-white/10 print:ml-0 print:space-y-1.5 print:border-0 print:pl-0">
                  {honors.map((node) => {
                    const active = isHighlighted(node.id);
                    const connected = isConnected(node.id);
                    const cross = crossNeighborsOf(node.id);
                    const topTier = ['icpc-2026', 'bakti-bca', 'osn-math', 'kmnr-19'].includes(node.id);

                    return (
                      <li
                        key={node.id}
                        id={`cv-node-${node.id}`}
                        onMouseEnter={() => setHoveredId(node.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        onClick={() => setPinnedId((p) => (p === node.id ? null : node.id))}
                        className={`relative -mx-3 cursor-pointer rounded-lg px-3 py-2.5 transition-colors print:mx-0 print:p-0 ${
                          active
                            ? 'bg-brand-500/[0.08]'
                            : connected
                              ? 'bg-brand-500/[0.04]'
                              : 'hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        <SpineVertex active={active} connected={connected} />

                        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                          <div className="flex min-w-0 items-baseline gap-3">
                            <span className="w-10 shrink-0 font-mono text-xs text-zinc-500 tabular-nums dark:text-zinc-500">
                              {node.period ?? '—'}
                            </span>
                            <div className="min-w-0">
                              <span className="font-semibold text-zinc-950 dark:text-zinc-100">{node.label}</span>
                              <span className="hidden text-sm text-zinc-600 print:inline"> — {node.subtitle}</span>
                            </div>
                          </div>

                          <div className="no-print flex shrink-0 flex-wrap items-center gap-1.5 pl-[3.25rem] sm:pl-0">
                            {node.subtitle && (
                              <span
                                className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-medium ${
                                  topTier
                                    ? 'border-brand-500/35 bg-brand-500/15 text-brand-700 dark:text-brand-300'
                                    : 'border-zinc-300/90 bg-[#eceef2]/80 text-zinc-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300'
                                }`}
                              >
                                {node.subtitle}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenInGraph(node.id);
                              }}
                              className="inline-flex h-6 w-6 items-center justify-center rounded text-zinc-500 transition-colors hover:bg-brand-500/10 hover:text-brand-700 dark:text-zinc-400 dark:hover:text-brand-400"
                              aria-label={`Open ${node.label} in 2D graph`}
                              title="Open in 2D graph"
                            >
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {cross.length > 0 && (
                          <div className="no-print mt-1.5 flex flex-wrap items-center gap-1.5 pl-[3.25rem]">
                            {cross.map((nb) => (
                              <button
                                key={nb.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  focusLocalNode(nb.id);
                                }}
                                onMouseEnter={() => setHoveredId(nb.id)}
                                onMouseLeave={() => setHoveredId(node.id)}
                                className="inline-flex items-center gap-1 font-mono text-[10.5px] text-zinc-600 transition-colors hover:text-brand-700 dark:text-zinc-400 dark:hover:text-brand-300"
                              >
                                <span className="text-brand-600 dark:text-brand-500">⊶</span>
                                {nb.shortLabel ?? nb.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* ── 04. SKILLS & DOMAINS (HUB MATRIX) ── */}
              <section aria-labelledby="sec-skills" className="p-6 sm:p-9 print:px-0 print:py-4">
                <SubgraphHeader id="sec-skills" index="04" title="Skills & Domains" vertexCount={skills.length} />

                {/* Core Hub Domains */}
                <div className="grid gap-3 sm:grid-cols-2 print:block print:space-y-2">
                  {coreDomains.map((domain) => {
                    const deg = degrees.get(domain.id) ?? 1;
                    const cross = crossNeighborsOf(domain.id);
                    const active = isHighlighted(domain.id);
                    const connected = isConnected(domain.id);

                    return (
                      <div
                        key={domain.id}
                        id={`cv-node-${domain.id}`}
                        onMouseEnter={() => setHoveredId(domain.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        onClick={() => setPinnedId((p) => (p === domain.id ? null : domain.id))}
                        className={`cursor-pointer rounded-lg border p-4 transition-colors print:border-0 print:p-0 ${
                          active
                            ? 'border-brand-500/60 bg-brand-500/[0.08]'
                            : connected
                              ? 'border-brand-500/40 bg-brand-500/[0.04]'
                              : 'border-zinc-300/85 bg-[#eceef2]/55 hover:border-zinc-400/80 dark:border-white/[0.08] dark:bg-white/[0.015] dark:hover:border-white/15'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">{domain.label}</h3>
                          <span className="no-print rounded border border-brand-500/30 bg-brand-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-700 dark:text-brand-400">
                            hub · deg({deg})
                          </span>
                        </div>
                        {domain.description?.[0] && (
                          <p className="mt-1.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-400">
                            {domain.description[0]}
                          </p>
                        )}
                        <div className="no-print mt-3 flex flex-wrap gap-1">
                          {cross.map((nb) => (
                            <button
                              key={nb.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                focusLocalNode(nb.id);
                              }}
                              className="rounded border border-zinc-300/85 bg-[#f1f3f6]/85 px-1.5 py-0.5 font-mono text-[10.5px] text-zinc-700 transition-colors hover:border-brand-500/45 hover:text-brand-700 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-brand-300"
                            >
                              ⊶ {nb.shortLabel ?? nb.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Programming Languages, Tools & Spoken Languages */}
                <div className="mt-5 grid gap-4 border-t border-zinc-300/80 pt-5 sm:grid-cols-[1fr_auto] dark:border-white/[0.07] print:mt-3 print:block print:border-0 print:pt-0">
                  <div>
                    <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-500">
                      Programming Languages &amp; Tools
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {techStack.map((tech) => {
                        const deg = degrees.get(tech.id) ?? 1;
                        const active = isHighlighted(tech.id);
                        const connected = isConnected(tech.id);
                        return (
                          <button
                            key={tech.id}
                            id={`cv-node-${tech.id}`}
                            type="button"
                            onMouseEnter={() => setHoveredId(tech.id)}
                            onMouseLeave={() => setHoveredId(null)}
                            onClick={() => setPinnedId((p) => (p === tech.id ? null : tech.id))}
                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                              active
                                ? 'border-brand-500 bg-brand-500/15 font-semibold text-brand-700 dark:text-brand-300'
                                : connected
                                  ? 'border-brand-500/45 bg-brand-500/[0.08] text-zinc-900 dark:text-zinc-100'
                                  : 'border-zinc-300/90 bg-[#eceef2]/80 text-zinc-800 hover:border-brand-500/45 dark:border-white/[0.09] dark:bg-white/[0.02] dark:text-zinc-200'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                active || connected ? 'bg-brand-500' : 'bg-zinc-400 dark:bg-zinc-600'
                              }`}
                            />
                            <span>{tech.label}</span>
                            <span className="no-print text-[10px] text-zinc-500 dark:text-zinc-500">d={deg}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sm:border-l sm:border-zinc-300/80 sm:pl-6 dark:sm:border-white/[0.07] print:mt-2 print:border-0 print:pl-0">
                    <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-500">
                      Languages
                    </p>
                    {spokenLanguages.map((lang) => (
                      <div
                        key={lang.id}
                        id={`cv-node-${lang.id}`}
                        onMouseEnter={() => setHoveredId(lang.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className="text-xs text-zinc-700 dark:text-zinc-300"
                      >
                        <span className="font-semibold text-zinc-950 dark:text-white">{lang.label}</span>
                        <span className="block text-zinc-600 dark:text-zinc-400">{lang.subtitle}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* ── ALGORITHMIC FOOTER CALLOUT ── */}
              <footer className="no-print flex flex-col justify-between gap-3 bg-zinc-300/25 px-6 py-4 sm:flex-row sm:items-center sm:px-9 dark:bg-[#090a0e]/45">
                <div className="flex items-center gap-2.5 text-xs text-zinc-700 dark:text-zinc-400">
                  <Route className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-500" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-zinc-900 dark:text-zinc-200">Shortest Path (BFS):</strong>{' '}
                    Trace how high-school math olympiads connect to ICPC Asia Jakarta Regional Finals.
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenPathFinder('osn-math')}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-300/90 bg-[#eceef2]/85 px-3 font-mono text-xs font-medium text-zinc-800 transition-colors hover:border-brand-500/50 hover:text-brand-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:text-brand-400"
                  >
                    Run BFS Finder
                  </button>
                  <button
                    type="button"
                    onClick={onExploreGraph}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand-600 px-3 font-mono text-xs font-semibold text-white transition-colors hover:bg-brand-500"
                  >
                    2D Canvas
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </footer>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
