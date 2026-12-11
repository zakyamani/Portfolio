import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ExternalLink,
  Mail,
} from 'lucide-react';
import type { AccentTheme } from '../../data/accentThemes';
import { graphNodes } from '../../data/graphNodes';
import { profile } from '../../data/profileMeta';
import { findTechItem, TECH_STACK, TechLogo } from '../../data/techStack';
import type { ClusterType, GraphNode, ThemeMode } from '../../types/graph';
import { groupByCluster, type AdjacencyList } from '../../utils/graphHelpers';
import type { BackdropLayout } from '../../utils/backdropLayout';
import { CodeforcesIcon, DiscordIcon, GitHubIcon, InstagramIcon, LinkedInIcon, TikTokIcon, XIcon } from '../ui/BrandIcons';
import InteractiveGraphBackdrop from './InteractiveGraphBackdrop';
import ProjectDetailModal from './ProjectDetailModal';

interface ClassicResumeViewProps {
  theme: ThemeMode;
  accent: AccentTheme;
  adj: AdjacencyList;
  backdropLayout: BackdropLayout;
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
      data-spine-vertex=""
      aria-hidden="true"
      className={`no-print group/vertex absolute -left-[25px] top-[7px] z-10 flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-all duration-200 ${
        active
          ? 'scale-110 border-brand-500 bg-brand-500 shadow-[0_0_0_3px_rgb(var(--brand-500)/0.22)]'
          : 'border-zinc-400/80 bg-[#d5d8df] data-[passed=true]:border-brand-500 dark:border-zinc-700 dark:bg-[#090a0e] dark:data-[passed=true]:border-brand-400'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full transition-colors duration-200 ${
          active
            ? 'bg-white'
            : 'bg-zinc-400 group-data-[passed=true]/vertex:bg-brand-500 dark:bg-zinc-600 dark:group-data-[passed=true]/vertex:bg-brand-400'
        }`}
      />
    </span>
  );
}

/** Open section header modeled as a named subgraph cluster. */
function SubgraphHeader({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  return (
    <div className="mb-6 flex items-center border-b border-zinc-300/65 pb-3 dark:border-white/[0.07]">
      <h2 id={id} className="text-lg font-bold uppercase tracking-[0.1em] text-brand-600 sm:text-xl dark:text-brand-400">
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
  backdropLayout,
  onOpenInGraph,
}: ClassicResumeViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const eduSpineRef = useRef<HTMLDivElement>(null);
  const eduBarRef = useRef<HTMLSpanElement>(null);
  const expSpineRef = useRef<HTMLDivElement>(null);
  const expBarRef = useRef<HTMLSpanElement>(null);
  const achSpineRef = useRef<HTMLUListElement>(null);
  const achBarRef = useRef<HTMLLIElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<GraphNode | null>(null);
  const [discordCopied, setDiscordCopied] = useState(false);

  const groups = useMemo(() => groupByCluster(graphNodes), []);

  const activeNeighbors = useMemo(() => {
    if (!hoveredId) return null;
    const set = new Set<string>([hoveredId]);
    adj.get(hoveredId)?.forEach((_, nb) => set.add(nb));
    return set;
  }, [hoveredId, adj]);

  useEffect(() => {
    if (!discordCopied) return;
    const t = window.setTimeout(() => setDiscordCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [discordCopied]);

  // Animate the theme-colored vertical spine fill on Education, Experience & Achievement as the user scrolls
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    let rafId = 0;

    const updateSpines = () => {
      rafId = 0;
      const scrollerRect = scroller.getBoundingClientRect();
      const vh = scroller.clientHeight;
      const remaining = Math.max(0, scroller.scrollHeight - vh - scroller.scrollTop);
      const bottomBoost = remaining < vh * 0.35 ? 1 - remaining / Math.max(vh * 0.35, 1) : 0;
      // Reading anchor starts around 60% of the viewport and smoothly reaches the bottom at page end
      const anchorY = scrollerRect.top + vh * (0.6 + 0.4 * bottomBoost);

      const pairs: Array<[HTMLElement | null, HTMLElement | null]> = [
        [eduSpineRef.current, eduBarRef.current],
        [expSpineRef.current, expBarRef.current],
        [achSpineRef.current, achBarRef.current],
      ];

      for (const [container, bar] of pairs) {
        if (!container || !bar) continue;
        const rect = container.getBoundingClientRect();
        const raw = (anchorY - rect.top) / Math.max(rect.height, 1);
        const progress = Math.max(0, Math.min(1, raw));
        bar.style.transform = `scaleY(${progress.toFixed(4)})`;

        const fillBottomY = rect.top + rect.height * progress;
        const vertices = container.querySelectorAll<HTMLElement>('[data-spine-vertex]');
        vertices.forEach((v) => {
          const vRect = v.getBoundingClientRect();
          const vCenterY = vRect.top + vRect.height * 0.5;
          v.dataset.passed = progress > 0.005 && vCenterY <= fillBottomY + 2 ? 'true' : 'false';
        });
      }
    };

    const scheduleUpdate = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateSpines);
    };

    scheduleUpdate();
    scroller.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      scroller.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  const leaves = (c: ClusterType) => groups[c].filter((n) => n.kind === 'leaf');
  const education = leaves('education');
  const experience = leaves('experience');
  const projects = leaves('projects');
  const honors = leaves('honors');

  return (
    <div ref={scrollRef} className="cv-grid-surface scrollbar-thin relative h-full w-full overflow-y-auto">
      {/* Living graph background: traveling accent node/edge signals + cursor-proximity edge bending */}
      <InteractiveGraphBackdrop
        layout={backdropLayout}
        theme={theme}
        accent={accent}
        activeId={hoveredId}
        activeNeighbors={activeNeighbors}
      />

      <main className="relative z-10 w-full px-5 pb-14 pt-2 sm:px-8 sm:pt-3 lg:px-10 print:p-0">
        {/* ───────────────────────────── CENTERED FRAMELESS HERO ───────────────────────────── */}
        <section
          id="cv-hero"
          className="flex flex-col items-center border-b border-zinc-300/60 pb-5 pt-0 text-center sm:pb-6 dark:border-white/[0.06] print:border-b print:pb-4 print:pt-0"
        >
          <div className="inline-block max-w-full">
            <div className="mb-1">
              <img
                src={`${import.meta.env.BASE_URL}profile-picture.png`}
                alt={profile.name}
                onMouseEnter={() => setHoveredId('zaky-amani')}
                onMouseLeave={() => setHoveredId(null)}
                className="mx-auto aspect-square w-1/2 rounded-2xl object-cover object-[50%_26%] transition-transform duration-200 hover:scale-[1.01] print:h-24 print:w-24"
              />
            </div>

            <div className="no-print mb-1 flex flex-wrap items-center justify-center gap-1.5">
              <a
                href={profile.linkedin.url}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setHoveredId('linkedin')}
                onMouseLeave={() => setHoveredId(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-300/85 bg-[#dfe2e8]/75 text-zinc-700 transition-colors hover:border-brand-500/50 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-brand-500/40 dark:hover:text-brand-400"
                aria-label="LinkedIn"
                title="LinkedIn"
              >
                <LinkedInIcon className="h-4 w-4" />
              </a>

              <a
                href={profile.github.url}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setHoveredId('contact-github')}
                onMouseLeave={() => setHoveredId(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-300/85 bg-[#dfe2e8]/75 text-zinc-700 transition-colors hover:border-brand-500/50 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-brand-500/40 dark:hover:text-brand-400"
                aria-label="GitHub"
                title="GitHub"
              >
                <GitHubIcon className="h-4 w-4" />
              </a>

              <a
                href={profile.codeforces.url}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setHoveredId('codeforces')}
                onMouseLeave={() => setHoveredId(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-300/85 bg-[#dfe2e8]/75 text-zinc-700 transition-colors hover:border-brand-500/50 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-brand-500/40 dark:hover:text-brand-400"
                aria-label="Codeforces"
                title="Codeforces"
              >
                <CodeforcesIcon className="h-4 w-4" />
              </a>

              <a
                href={profile.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setHoveredId('instagram')}
                onMouseLeave={() => setHoveredId(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-300/85 bg-[#dfe2e8]/75 text-zinc-700 transition-colors hover:border-brand-500/50 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-brand-500/40 dark:hover:text-brand-400"
                aria-label="Instagram"
                title="Instagram"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>

              <a
                href={profile.x.url}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setHoveredId('x')}
                onMouseLeave={() => setHoveredId(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-300/85 bg-[#dfe2e8]/75 text-zinc-700 transition-colors hover:border-brand-500/50 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-brand-500/40 dark:hover:text-brand-400"
                aria-label="X"
                title="X"
              >
                <XIcon className="h-3.5 w-3.5" />
              </a>

              <a
                href={profile.tiktok.url}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setHoveredId('tiktok')}
                onMouseLeave={() => setHoveredId(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-300/85 bg-[#dfe2e8]/75 text-zinc-700 transition-colors hover:border-brand-500/50 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-brand-500/40 dark:hover:text-brand-400"
                aria-label="TikTok"
                title="TikTok"
              >
                <TikTokIcon className="h-4 w-4" />
              </a>

              <a
                href={`mailto:${profile.email}`}
                onMouseEnter={() => setHoveredId('email')}
                onMouseLeave={() => setHoveredId(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-300/85 bg-[#dfe2e8]/75 text-zinc-700 transition-colors hover:border-brand-500/50 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-brand-500/40 dark:hover:text-brand-400"
                aria-label="Send email"
                title={`Email (${profile.email})`}
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                onMouseEnter={() => setHoveredId('discord')}
                onMouseLeave={() => setHoveredId(null)}
                onClick={async () => {
                  if (await copyToClipboard(profile.discord.username)) setDiscordCopied(true);
                }}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                  discordCopied
                    ? 'border-brand-500 bg-brand-500/15 text-brand-600 dark:text-brand-400'
                    : 'border-zinc-300/85 bg-[#dfe2e8]/75 text-zinc-700 hover:border-brand-500/50 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-brand-500/40 dark:hover:text-brand-400'
                }`}
                aria-label="Copy Discord username"
                title={discordCopied ? 'Discord copied!' : `Copy Discord (${profile.discord.username})`}
              >
                {discordCopied ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <DiscordIcon className="h-4 w-4" />
                )}
              </button>
              <span className="sr-only" aria-live="polite">
                {discordCopied ? 'Discord username copied to clipboard' : ''}
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-[-0.03em] text-zinc-950 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08] dark:text-zinc-50">
              {profile.name}
            </h1>
          </div>

          <p className="mt-0.5 text-sm font-medium text-zinc-700 sm:text-base dark:text-zinc-300">
            Informatics Engineering @ Institut Teknologi Bandung
          </p>

          {/* Print-only clean contact line */}
          <p className="mt-2 hidden text-xs text-zinc-700 print:block">
            {profile.email} · {profile.linkedin.label} · {profile.location}
          </p>
        </section>

        {/* ───────────────────────────── FRAMELESS FULL-WIDTH BODY ───────────────────────────── */}
        <div className="w-full space-y-9 pt-7 print:space-y-6 print:pt-4">
            {/* ── 01. ABOUT ME ── */}
            <section aria-labelledby="sec-about">
              <SubgraphHeader id="sec-about" title="About Me" />
              <p className="max-w-4xl text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                {profile.summary}
              </p>
            </section>

            {/* ── 02. EDUCATION ── */}
            <section aria-labelledby="sec-education">
              <SubgraphHeader id="sec-education" title="Education" />

              <div
                ref={eduSpineRef}
                className="relative ml-2 space-y-6 border-l border-zinc-400/45 pl-6 dark:border-white/10 print:ml-0 print:space-y-3 print:border-0 print:pl-0"
              >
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
                <span
                  ref={eduBarRef}
                  aria-hidden="true"
                  className="no-print pointer-events-none absolute -left-[1.5px] top-0 !mt-0 h-full w-[2px] origin-top rounded-full bg-brand-500 shadow-[0_0_8px_rgb(var(--brand-500)/0.5)] will-change-transform dark:bg-brand-400"
                  style={{ transform: 'scaleY(0)' }}
                />
              </div>
            </section>

            {/* ── 03. EXPERIENCE ── */}
            <section aria-labelledby="sec-experience">
              <SubgraphHeader id="sec-experience" title="Experience" />

              <div
                ref={expSpineRef}
                className="relative ml-2 space-y-6 border-l border-zinc-400/45 pl-6 dark:border-white/10 print:ml-0 print:space-y-3 print:border-0 print:pl-0"
              >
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
                          <span className="text-[15px] font-semibold text-brand-700 dark:text-brand-400">@ {orgTitle}</span>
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
                <span
                  ref={expBarRef}
                  aria-hidden="true"
                  className="no-print pointer-events-none absolute -left-[1.5px] top-0 !mt-0 h-full w-[2px] origin-top rounded-full bg-brand-500 shadow-[0_0_8px_rgb(var(--brand-500)/0.5)] will-change-transform dark:bg-brand-400"
                  style={{ transform: 'scaleY(0)' }}
                />
              </div>
            </section>

            {/* ── 04. ACHIEVEMENT ── */}
            <section aria-labelledby="sec-honors">
              <SubgraphHeader id="sec-honors" title="Achievement" />

              <ul
                ref={achSpineRef}
                className="relative ml-2 space-y-1.5 border-l border-zinc-400/45 pl-6 dark:border-white/10 print:ml-0 print:space-y-1.5 print:border-0 print:pl-0"
              >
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
                                  : 'border-zinc-300/85 bg-[#dfe2e8]/75 text-zinc-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300'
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
                <li
                  ref={achBarRef}
                  aria-hidden="true"
                  className="no-print pointer-events-none absolute -left-[1.5px] top-0 !mt-0 h-full w-[2px] origin-top list-none rounded-full bg-brand-500 shadow-[0_0_8px_rgb(var(--brand-500)/0.5)] will-change-transform dark:bg-brand-400"
                  style={{ transform: 'scaleY(0)' }}
                />
              </ul>
            </section>

            {/* ── 05. WHAT I'VE BUILT ── */}
            <section aria-labelledby="sec-projects">
              <SubgraphHeader id="sec-projects" title="What I've Built" />

              <div className="grid gap-4 sm:grid-cols-2">
                {projects.map((node) => {
                  const active = hoveredId === node.id;
                  const cleanUrl = node.url ? node.url.replace(/^https?:\/\//, '').replace(/\/+$/, '') : null;
                  const imageSrc = node.image ? `${import.meta.env.BASE_URL}${node.image}` : null;

                  return (
                    <article
                      key={node.id}
                      id={`cv-node-${node.id}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedProject(node)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedProject(node);
                        }
                      }}
                      onMouseEnter={() => setHoveredId(node.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      aria-label={`View details for ${node.label}`}
                      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 print:break-inside-avoid ${
                        active
                          ? 'border-brand-500/60 bg-brand-500/[0.06]'
                          : 'border-zinc-300/85 bg-[#dfe2e8]/65 hover:border-brand-500/45 dark:border-white/[0.09] dark:bg-white/[0.025]'
                      }`}
                    >
                      {imageSrc ? (
                        <div className="relative overflow-hidden border-b border-zinc-300/70 bg-zinc-950/90 dark:border-white/[0.08]">
                          <img
                            src={imageSrc}
                            alt={`${node.label} preview`}
                            loading="lazy"
                            className="aspect-[16/9] w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                      ) : (
                        <div className="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden border-b border-zinc-300/70 bg-[#0d0f16] dark:border-white/[0.08]">
                          <svg
                            viewBox="0 0 320 180"
                            aria-hidden="true"
                            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                          >
                            <defs>
                              <radialGradient id={`glow-${node.id}`} cx="50%" cy="50%" r="55%">
                                <stop offset="0%" stopColor="rgb(var(--brand-500))" stopOpacity="0.28" />
                                <stop offset="100%" stopColor="rgb(var(--brand-500))" stopOpacity="0" />
                              </radialGradient>
                            </defs>
                            <rect width="320" height="180" fill={`url(#glow-${node.id})`} />
                            <g stroke="rgba(161,161,170,0.32)" strokeWidth="1.2">
                              <line x1="160" y1="90" x2="86" y2="52" />
                              <line x1="160" y1="90" x2="92" y2="128" />
                              <line x1="160" y1="90" x2="164" y2="34" />
                              <line x1="160" y1="90" x2="236" y2="58" />
                              <line x1="160" y1="90" x2="232" y2="128" />
                              <line x1="86" y1="52" x2="46" y2="38" />
                              <line x1="86" y1="52" x2="54" y2="76" />
                              <line x1="236" y1="58" x2="274" y2="42" />
                              <line x1="236" y1="58" x2="278" y2="84" />
                              <line x1="232" y1="128" x2="268" y2="146" />
                              <line x1="92" y1="128" x2="52" y2="144" />
                            </g>
                            <g stroke="rgb(var(--brand-400))" strokeOpacity="0.55" strokeWidth="1.4" strokeDasharray="3 3">
                              <line x1="164" y1="34" x2="236" y2="58" />
                              <line x1="86" y1="52" x2="164" y2="34" />
                            </g>
                            <circle cx="86" cy="52" r="5" fill="#fb923c" />
                            <circle cx="92" cy="128" r="5" fill="#38bdf8" />
                            <circle cx="164" cy="34" r="5" fill="#facc15" />
                            <circle cx="236" cy="58" r="5.5" fill="#2dd4bf" />
                            <circle cx="232" cy="128" r="5" fill="#c084fc" />
                            <circle cx="46" cy="38" r="3" fill="#fb923c" fillOpacity="0.8" />
                            <circle cx="54" cy="76" r="3" fill="#fb923c" fillOpacity="0.8" />
                            <circle cx="274" cy="42" r="3" fill="#2dd4bf" fillOpacity="0.8" />
                            <circle cx="278" cy="84" r="3" fill="#2dd4bf" fillOpacity="0.8" />
                            <circle cx="268" cy="146" r="3" fill="#c084fc" fillOpacity="0.8" />
                            <circle cx="52" cy="144" r="3" fill="#38bdf8" fillOpacity="0.8" />
                            <circle cx="160" cy="90" r="10" fill="rgb(var(--brand-500))" />
                            <circle cx="160" cy="90" r="16" fill="none" stroke="rgb(var(--brand-400))" strokeOpacity="0.45" strokeWidth="1.2" />
                          </svg>
                        </div>
                      )}

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold text-zinc-950 transition-colors group-hover:text-brand-600 dark:text-zinc-100 dark:group-hover:text-brand-400">
                                {node.label}
                              </h3>
                              {node.role && (
                                <span className="inline-flex items-center rounded-md border border-brand-500/35 bg-brand-500/12 px-2 py-0.5 font-mono text-[11px] font-medium text-brand-700 dark:text-brand-300">
                                  {node.role}
                                </span>
                              )}
                            </div>
                            {node.subtitle && (
                              <p className="mt-1 text-sm font-medium text-zinc-600 dark:text-zinc-400">
                                {node.subtitle}
                              </p>
                            )}
                          </div>

                          <div className="no-print flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenInGraph(node.id);
                              }}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 opacity-0 transition-all hover:bg-brand-500/10 hover:text-brand-600 focus:opacity-100 group-hover:opacity-100 dark:hover:text-brand-400"
                              aria-label={`Open ${node.label} in 2D graph`}
                              title="Open in 2D graph"
                            >
                              <ArrowUpRight className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-zinc-300/60 pt-3.5 dark:border-white/[0.07]">
                          {node.techStack && node.techStack.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {node.techStack.map((techName) => {
                                const item = findTechItem(techName);
                                return (
                                  <span
                                    key={techName}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300/85 bg-white/55 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200"
                                  >
                                    {item && <TechLogo item={item} theme={theme} className="h-3.5 w-3.5 shrink-0" />}
                                    <span>{item?.name ?? techName}</span>
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          {node.url && cleanUrl && (
                            <a
                              href={node.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 font-mono text-xs font-medium text-brand-700 transition-colors hover:underline dark:text-brand-400"
                            >
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>{cleanUrl}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* ── 06. TECH STACK ── */}
            <section aria-labelledby="sec-tech-stack">
              <SubgraphHeader id="sec-tech-stack" title="Tech Stack" />

              <div className="space-y-7">
                {TECH_STACK.map((category) => (
                  <div
                    key={category.title}
                    className="grid gap-3 sm:grid-cols-[140px_1fr] sm:items-start sm:gap-6"
                  >
                    <h3 className="pt-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-zinc-500 sm:text-sm dark:text-zinc-400">
                      {category.title}
                    </h3>
                    <div className="flex flex-wrap gap-2.5">
                      {category.items.map((item) => {
                        const active = Boolean(item.nodeId && hoveredId === item.nodeId);
                        const baseClasses = `inline-flex items-center gap-2.5 rounded-xl border px-4 py-2.5 font-mono text-sm font-medium transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-500/15 font-semibold text-brand-700 dark:text-brand-300'
                            : 'border-zinc-300/85 bg-[#dfe2e8]/75 text-zinc-800 hover:border-brand-500/45 dark:border-white/[0.09] dark:bg-white/[0.025] dark:text-zinc-200'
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
        </div>
      </main>

      <ProjectDetailModal
        project={selectedProject}
        theme={theme}
        onClose={() => setSelectedProject(null)}
        onOpenInGraph={(id) => {
          setSelectedProject(null);
          onOpenInGraph(id);
        }}
      />
    </div>
  );
}
