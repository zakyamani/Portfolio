import { useMemo } from 'react';
import { Calendar, Download, Mail, MapPin, Network, Printer } from 'lucide-react';
import { graphNodes } from '../../data/graphNodes';
import { clusterMeta, profile } from '../../data/profileMeta';
import type { ClusterType, GraphNode, ThemeMode } from '../../types/graph';
import { groupByCluster } from '../../utils/graphHelpers';
import { ClusterIcon } from '../ui/ClusterIcon';
import { LinkedInIcon } from '../ui/BrandIcons';
import { cvHref } from '../hud/TopNavbar';

interface ClassicResumeViewProps {
  theme: ThemeMode;
  /** Switch to the graph view and focus a node. */
  onOpenInGraph: (id: string) => void;
}

function Section({
  cluster,
  title,
  theme,
  children,
}: {
  cluster: ClusterType;
  title: string;
  theme: ThemeMode;
  children: React.ReactNode;
}) {
  const color = clusterMeta[cluster].color[theme];
  return (
    <section aria-labelledby={`sec-${cluster}`} className="mt-10 break-inside-avoid-page">
      <h2
        id={`sec-${cluster}`}
        className="mb-4 flex items-center gap-2 border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-500 dark:border-white/10 dark:text-slate-400"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-md" style={{ backgroundColor: `${color}1f`, color }}>
          <ClusterIcon cluster={cluster} className="h-3.5 w-3.5" />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Entry({ node, onOpenInGraph }: { node: GraphNode; onOpenInGraph: (id: string) => void }) {
  return (
    <article className="group relative break-inside-avoid py-3">
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h3 className="font-semibold text-slate-900 dark:text-white">
          {node.organization && node.cluster === 'experience' ? node.organization : node.label}
        </h3>
        {node.period && (
          <p className="flex shrink-0 items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
            <Calendar className="h-3 w-3 print:hidden" aria-hidden="true" />
            {node.period}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        {node.subtitle && <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{node.subtitle}</p>}
        {node.location && (
          <p className="flex shrink-0 items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <MapPin className="h-3 w-3 print:hidden" aria-hidden="true" />
            {node.location}
          </p>
        )}
      </div>
      {node.description && node.cluster !== 'honors' && (
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-600 marker:text-slate-400 dark:text-slate-400">
          {node.description.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => onOpenInGraph(node.id)}
        className="no-print absolute -left-9 top-3.5 hidden h-7 w-7 items-center justify-center rounded-lg text-slate-400 opacity-0 transition-opacity hover:bg-slate-900/5 hover:text-brand-600 focus:opacity-100 group-hover:opacity-100 lg:flex dark:hover:bg-white/10"
        aria-label={`View ${node.label} in graph`}
        title="View in graph"
      >
        <Network className="h-4 w-4" />
      </button>
    </article>
  );
}

/** Linear, recruiter-friendly CV view built from the same graph data (accessible & printable). */
export default function ClassicResumeView({ theme, onOpenInGraph }: ClassicResumeViewProps) {
  const groups = useMemo(() => groupByCluster(graphNodes), []);
  const leaves = (c: ClusterType) => groups[c].filter((n) => n.kind === 'leaf');

  const skills = leaves('skills');
  const tech = skills.filter((n) => n.subtitle === 'Programming Language' || n.subtitle === 'Tools');
  const interests = skills.filter((n) => n.subtitle?.startsWith('Core Interest'));
  const languages = skills.filter((n) => n.id === 'english');
  const education = leaves('education').filter((n) => n.id !== 'gpa');

  return (
    <div className="scrollbar-thin h-full overflow-y-auto">
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6 sm:pt-28 print:pt-0">
        <article className="rounded-3xl border border-slate-200 bg-white px-6 py-8 shadow-sm sm:px-12 sm:py-12 dark:border-white/10 dark:bg-slate-900/60 print:border-0 print:p-0 print:shadow-none">
          {/* Header */}
          <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">{profile.name}</h1>
              <p className="mt-2 text-base text-slate-600 dark:text-slate-300">{profile.headline}</p>
              <address className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm not-italic text-slate-600 dark:text-slate-400">
                <a href={`mailto:${profile.email}`} className="inline-flex items-center gap-1.5 hover:text-brand-600">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  {profile.email}
                </a>
                <a
                  href={profile.linkedin.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-brand-600"
                >
                  <LinkedInIcon className="h-4 w-4" />
                  {profile.linkedin.label}
                </a>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {profile.location}
                </span>
              </address>
            </div>
            <div className="no-print flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print
              </button>
              <a
                href={cvHref}
                download={profile.cvFileName}
                className="inline-flex h-9 items-center gap-2 rounded-xl bg-brand-600 px-3 text-sm font-semibold text-white hover:bg-brand-700"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                PDF
              </a>
            </div>
          </header>

          <p className="mt-6 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{profile.summary}</p>

          <Section cluster="education" title="Education" theme={theme}>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {education.map((n) => (
                <Entry key={n.id} node={n} onOpenInGraph={onOpenInGraph} />
              ))}
            </div>
          </Section>

          <Section cluster="experience" title="Experience" theme={theme}>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {leaves('experience').map((n) => (
                <Entry key={n.id} node={n} onOpenInGraph={onOpenInGraph} />
              ))}
            </div>
          </Section>

          <Section cluster="honors" title="Honors & Awards" theme={theme}>
            <ul className="space-y-2.5">
              {leaves('honors').map((n) => (
                <li key={n.id} className="flex flex-col gap-0.5 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <span>
                    <button
                      type="button"
                      onClick={() => onOpenInGraph(n.id)}
                      className="text-left font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-300"
                      title="View in graph"
                    >
                      {n.label}
                    </button>
                    <span className="text-slate-600 dark:text-slate-400"> — {n.subtitle}</span>
                  </span>
                  {n.period && <span className="shrink-0 font-mono text-xs text-slate-500">{n.period}</span>}
                </li>
              ))}
            </ul>
          </Section>

          <Section cluster="skills" title="Skills & Interests" theme={theme}>
            <dl className="grid gap-3 text-sm sm:grid-cols-[200px_1fr]">
              <dt className="font-semibold text-slate-900 dark:text-white">Programming &amp; Tools</dt>
              <dd className="flex flex-wrap gap-1.5">
                {tech.map((n) => (
                  <span
                    key={n.id}
                    className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700 dark:bg-white/5 dark:text-slate-300"
                  >
                    {n.label}
                  </span>
                ))}
              </dd>
              <dt className="font-semibold text-slate-900 dark:text-white">Core Interests</dt>
              <dd className="text-slate-600 dark:text-slate-400">
                Competitive Programming, Mathematics (Calculus, Discrete Mathematics, Logic)
                <span className="sr-only">{interests.map((n) => n.label).join(', ')}</span>
              </dd>
              <dt className="font-semibold text-slate-900 dark:text-white">Languages</dt>
              <dd className="text-slate-600 dark:text-slate-400">
                {languages.map((n) => `${n.label} (${n.subtitle})`).join(', ')}
              </dd>
            </dl>
          </Section>
        </article>
      </main>
    </div>
  );
}
