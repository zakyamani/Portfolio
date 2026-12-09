import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Mail,
} from 'lucide-react';
import type { AccentTheme } from '../../data/accentThemes';
import { graphNodes } from '../../data/graphNodes';
import { profile } from '../../data/profileMeta';
import { TECH_STACK, TechLogo } from '../../data/techStack';
import type { ClusterType, ThemeMode } from '../../types/graph';
import { groupByCluster, type AdjacencyList } from '../../utils/graphHelpers';
import { LinkedInIcon } from '../ui/BrandIcons';
import InteractiveGraphBackdrop from './InteractiveGraphBackdrop';

interface ClassicResumeViewProps {
  theme: ThemeMode;
  accent: AccentTheme;
  adj: AdjacencyList;
  /** Switch to the 2D graph view and focus a specific node. */
  onOpenInGraph: (id: string) => void;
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

/** Vertex indicator mounted on the left topological spine of CV sections. */
function SpineVertex({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`no-print absolute -left-[25px] top-[7px] flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-all ${
        active
          ? 'scale-110 border-brand-500 bg-brand-500 shadow-[0_0_0_3px_rgb(var(--brand-500)/0.22)]'
          : 'border-zinc-400/80 bg-[#e4e6eb] dark:border-zinc-700 dark:bg-[#090a0e]'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full transition-colors ${
          active ? 'bg-white' : 'bg-zinc-400 dark:bg-zinc-600'
        }`}
      />
    </span>
  );
}

/** Open section header modeled as a named subgraph cluster. */
function SubgraphHeader({
  id,
  index,
  title,
}: {
  id: string;
  index: string;
  title: string;
}) {
  return (
    <div className="mb-6 flex items-center gap-2.5 border-b border-zinc-300/65 pb-3 dark:border-white/[0.07]">
      <span className="inline-flex h-5 items-center rounded border border-brand-500/30 bg-brand-500/10 px-1.5 font-mono text-[11px] font-semibold text-brand-700 dark:text-brand-400">
        {index}
      </span>
      <h2 id={id} className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-900 dark:text-zinc-100">
        {title}
      </h2>
    </div>
  );
}

/**
 * Full-width, frameless, clean Graph-Themed Modern Classic CV.
 * Sits directly on top of the interactive animated knowledge-graph canvas backdrop.
 */
export default function ClassicResumeView({
  theme,
  accent,
  adj,
  onOpenInGraph,
}: ClassicResumeViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const groups = useMemo(() => groupByCluster(graphNodes), []);

  const activeNeighbors = useMemo(() => {
    if (!hoveredId) return null;
    const set = new Set<string>([hoveredId]);
    adj.get(hoveredId)?.forEach((_, nb) => set.add(nb));
    return set;
  }, [hoveredId, adj]);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const scrollToNode = useCallback((id: string) => {
    const el = document.getElementById(`cv-node-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  const leaves = (c: ClusterType) => groups[c].filter((n) => n.kind === 'leaf');
  const education = leaves('education').filter((n) => n.id !== 'gpa');
  const experience = leaves('experience');
  const honors = leaves('honors');

  const METRICS = [
    { index: '01', label: 'CUMULATIVE GPA', value: '3.90', unit: '/ 4.00', sub: 'B.Sc. Informatics @ ITB', nodeId: 'itb' },
    { index: '02', label: 'ICPC REGIONAL', value: '#7', unit: 'National', sub: '30th · Asia Jakarta 2026', nodeId: 'icpc-2026' },
    { index: '03', label: 'INC NATIONAL', value: '#21', unit: 'Overall', sub: 'Indonesia National Contest', nodeId: 'inc-2026' },
    { index: '04', label: 'MERIT GRANT', value: 'BCA', unit: 'Scholar', sub: 'Bakti BCA Awardee', nodeId: 'bakti-bca' },
  ] as const;

  return (
    <div ref={scrollRef} className="cv-grid-surface scrollbar-thin relative h-full w-full overflow-y-auto">
      {/* Living graph background: traveling accent node/edge signals + cursor-proximity edge bending */}
      <InteractiveGraphBackdrop
        theme={theme}
        accent={accent}
        activeId={hoveredId}
        activeNeighbors={activeNeighbors}
      />

      <main className="relative z-10 w-full px-5 pb-14 pt-12 sm:px-8 lg:px-10 print:p-0">
        {/* ───────────────────────────── CENTERED FRAMELESS HERO ───────────────────────────── */}
        <section
          id="cv-hero"
          className="flex flex-col items-center border-b border-zinc-300/60 pb-5 pt-0 text-center sm:pb-6 dark:border-white/[0.06] print:border-b print:pb-4 print:pt-0"
        >
          <div className="inline-block max-w-full">
            <div className="mb-2.5">
              <img
                src={`${import.meta.env.BASE_URL}profile-picture.png`}
                alt={profile.name}
                onMouseEnter={() => setHoveredId('zaky-amani')}
                onMouseLeave={() => setHoveredId(null)}
                className="mx-auto aspect-square w-1/2 rounded-2xl object-cover object-[50%_26%] transition-transform duration-200 hover:scale-[1.01] print:h-24 print:w-24"
              />
            </div>

            <h1 className="text-3xl font-bold tracking-[-0.03em] text-zinc-950 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08] dark:text-zinc-50">
              {profile.name}
            </h1>
          </div>

          <p className="mt-1.5 text-sm font-medium text-zinc-700 sm:text-base dark:text-zinc-300">
            Informatics Engineering @ Institut Teknologi Bandung
            <span className="mx-2 text-brand-600 dark:text-brand-500" aria-hidden="true">
              /
            </span>
            Competitive Programmer &amp; Problem Setter
          </p>

          {/* Print-only clean contact line */}
          <p className="mt-2 hidden text-xs text-zinc-700 print:block">
            {profile.email} · {profile.linkedin.label} · {profile.location}
          </p>
        </section>

        {/* ───────────────────────────── OPEN FULL-WIDTH METRICS ROW ───────────────────────────── */}
        <section
          aria-label="Key highlights"
          className="no-print grid grid-cols-2 gap-3 border-b border-zinc-300/60 py-3.5 sm:grid-cols-4 sm:gap-5 dark:border-white/[0.06]"
        >
          {METRICS.map((m) => {
            const active = hoveredId === m.nodeId;
            return (
              <button
                key={m.index}
                type="button"
                onMouseEnter={() => setHoveredId(m.nodeId)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => scrollToNode(m.nodeId)}
                className={`group rounded-lg px-3 py-2.5 text-left transition-colors ${
                  active
                    ? 'bg-brand-500/[0.09]'
                    : 'hover:bg-zinc-900/[0.035] dark:hover:bg-white/[0.025]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] tracking-wider text-zinc-500 dark:text-zinc-500">
                  <span>
                    <span className="font-semibold text-brand-600 dark:text-brand-500">{m.index}</span> / {m.label}
                  </span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-colors ${
                      active ? 'bg-brand-500' : 'bg-zinc-400/80 group-hover:bg-brand-500 dark:bg-zinc-700'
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

        {/* ───────────────────────────── FRAMELESS FULL-WIDTH BODY ───────────────────────────── */}
        <div className="w-full space-y-9 pt-5 print:space-y-6 print:pt-4">
            {/* ── 01. ABOUT ME ── */}
            <section aria-labelledby="sec-about">
              <SubgraphHeader id="sec-about" index="01" title="About Me" />
              <p className="max-w-4xl text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                {profile.summary}
              </p>
            </section>

            {/* ── 02. EDUCATION ── */}
            <section aria-labelledby="sec-education">
              <SubgraphHeader id="sec-education" index="02" title="Education" />

              <div className="relative ml-2 space-y-6 border-l border-zinc-300/80 pl-6 dark:border-white/10 print:ml-0 print:space-y-3 print:border-0 print:pl-0">
                {education.map((node) => {
                  const active = hoveredId === node.id;
                  return (
                    <article
                      key={node.id}
                      id={`cv-node-${node.id}`}
                      onMouseEnter={() => setHoveredId(node.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      className={`group relative -mx-3 rounded-lg px-3 py-2 transition-colors print:mx-0 print:p-0 ${
                        active ? 'bg-brand-500/[0.06]' : 'hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.02]'
                      }`}
                    >
                      <SpineVertex active={active} />

                      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                        <div className="flex items-baseline gap-2">
                          <div>
                            <h3 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-100">
                              {node.label}
                            </h3>
                            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{node.subtitle}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-start gap-2 sm:text-right">
                          <div className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                            {node.period && <p>{node.period}</p>}
                            {node.location && (
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-500">{node.location}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenInGraph(node.id)}
                            className="no-print mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded text-zinc-400 opacity-0 transition-all hover:bg-brand-500/10 hover:text-brand-600 focus:opacity-100 group-hover:opacity-100 dark:hover:text-brand-400"
                            aria-label={`Open ${node.label} in 2D graph`}
                            title="Open in 2D graph"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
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
                    </article>
                  );
                })}
              </div>
            </section>

            {/* ── 03. EXPERIENCE ── */}
            <section aria-labelledby="sec-experience">
              <SubgraphHeader id="sec-experience" index="03" title="Experience" />

              <div className="relative ml-2 space-y-6 border-l border-zinc-300/80 pl-6 dark:border-white/10 print:ml-0 print:space-y-3 print:border-0 print:pl-0">
                {experience.map((node) => {
                  const active = hoveredId === node.id;
                  const orgTitle = node.organization ?? node.label;

                  return (
                    <article
                      key={node.id}
                      id={`cv-node-${node.id}`}
                      onMouseEnter={() => setHoveredId(node.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      className={`group relative -mx-3 rounded-lg px-3 py-2 transition-colors print:mx-0 print:p-0 ${
                        active ? 'bg-brand-500/[0.06]' : 'hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.02]'
                      }`}
                    >
                      <SpineVertex active={active} />

                      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <h3 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-100">
                            {node.subtitle ?? node.label}
                          </h3>
                          <span className="font-mono text-xs text-brand-700 dark:text-brand-400">@ {orgTitle}</span>
                        </div>
                        <div className="flex shrink-0 items-start gap-2 sm:text-right">
                          <div className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                            {node.period && <p>{node.period}</p>}
                            {node.location && (
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-500">{node.location}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenInGraph(node.id)}
                            className="no-print mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded text-zinc-400 opacity-0 transition-all hover:bg-brand-500/10 hover:text-brand-600 focus:opacity-100 group-hover:opacity-100 dark:hover:text-brand-400"
                            aria-label={`Open ${node.label} in 2D graph`}
                            title="Open in 2D graph"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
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
                    </article>
                  );
                })}
              </div>
            </section>

            {/* ── 04. HONORS & AWARDS ── */}
            <section aria-labelledby="sec-honors">
              <SubgraphHeader id="sec-honors" index="04" title="Honors & Awards" />

              <ul className="relative ml-2 space-y-1.5 border-l border-zinc-300/80 pl-6 dark:border-white/10 print:ml-0 print:space-y-1.5 print:border-0 print:pl-0">
                {honors.map((node) => {
                  const active = hoveredId === node.id;
                  const topTier = ['icpc-2026', 'bakti-bca', 'osn-math', 'kmnr-19'].includes(node.id);

                  return (
                    <li
                      key={node.id}
                      id={`cv-node-${node.id}`}
                      onMouseEnter={() => setHoveredId(node.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      className={`group relative -mx-3 rounded-lg px-3 py-2 transition-colors print:mx-0 print:p-0 ${
                        active ? 'bg-brand-500/[0.06]' : 'hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.02]'
                      }`}
                    >
                      <SpineVertex active={active} />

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
                                  : 'border-zinc-300/85 bg-[#eceef2]/75 text-zinc-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300'
                              }`}
                            >
                              {node.subtitle}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenInGraph(node.id)}
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-zinc-400 opacity-0 transition-all hover:bg-brand-500/10 hover:text-brand-700 focus:opacity-100 group-hover:opacity-100 dark:hover:text-brand-400"
                            aria-label={`Open ${node.label} in 2D graph`}
                            title="Open in 2D graph"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* ── 05. TECH STACK ── */}
            <section aria-labelledby="sec-tech-stack">
              <SubgraphHeader id="sec-tech-stack" index="05" title="Tech Stack" />

              <div className="space-y-6">
                {TECH_STACK.map((category) => (
                  <div
                    key={category.title}
                    className="grid gap-2.5 sm:grid-cols-[120px_1fr] sm:items-start sm:gap-6"
                  >
                    <h3 className="pt-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                      {category.title}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {category.items.map((item) => {
                        const active = Boolean(item.nodeId && hoveredId === item.nodeId);
                        const baseClasses = `inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-500/15 font-semibold text-brand-700 dark:text-brand-300'
                            : 'border-zinc-300/85 bg-[#eceef2]/75 text-zinc-800 hover:border-brand-500/45 dark:border-white/[0.09] dark:bg-white/[0.025] dark:text-zinc-200'
                        }`;

                        if (item.nodeId) {
                          return (
                            <button
                              key={item.name}
                              id={`cv-node-${item.nodeId}`}
                              type="button"
                              onMouseEnter={() => setHoveredId(item.nodeId!)}
                              onMouseLeave={() => setHoveredId(null)}
                              onClick={() => onOpenInGraph(item.nodeId!)}
                              className={baseClasses}
                              title={`Open ${item.name} in 2D graph`}
                            >
                              <TechLogo item={item} theme={theme} />
                              <span>{item.name}</span>
                            </button>
                          );
                        }

                        return (
                          <span key={item.name} className={baseClasses}>
                            <TechLogo item={item} theme={theme} />
                            <span>{item.name}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* ── CONTACT ME ON ── */}
            <footer id="sec-contact" className="no-print border-t border-zinc-300/60 pt-8 dark:border-white/[0.06]">
              <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">
                Contact me on
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={profile.linkedin.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseEnter={() => setHoveredId('linkedin')}
                  onMouseLeave={() => setHoveredId(null)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-300/85 bg-[#eceef2]/75 px-3.5 text-xs font-medium text-zinc-800 transition-colors hover:border-brand-500/50 hover:text-brand-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:border-brand-500/40 dark:hover:text-brand-400"
                >
                  <LinkedInIcon className="h-3.5 w-3.5 text-brand-600 dark:text-brand-500" />
                  <span>{profile.linkedin.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                </a>

                <div
                  onMouseEnter={() => setHoveredId('email')}
                  onMouseLeave={() => setHoveredId(null)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-300/85 bg-[#eceef2]/75 pl-3.5 pr-2 font-mono text-xs text-zinc-800 transition-colors hover:border-zinc-400 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:border-white/20"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-500" aria-hidden="true" />
                  <a href={`mailto:${profile.email}`} className="hover:underline">
                    {profile.email}
                  </a>
                  <button
                    type="button"
                    onClick={async () => setCopied(await copyToClipboard(profile.email))}
                    className="inline-flex items-center gap-1 rounded bg-zinc-300/60 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700 transition-colors hover:bg-brand-500/15 hover:text-brand-700 dark:bg-white/[0.08] dark:text-zinc-300 dark:hover:text-brand-300"
                    aria-label="Copy email address"
                    title="Click to copy email"
                  >
                    {copied ? <Check className="h-3 w-3 text-brand-600 dark:text-brand-500" /> : <Copy className="h-3 w-3" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </footer>
        </div>
      </main>
    </div>
  );
}
