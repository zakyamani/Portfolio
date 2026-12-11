import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Check, ChevronLeft, ChevronRight, ExternalLink, Mail, MapPin, Route, X } from 'lucide-react';
import type { GraphNode, LinkType, ThemeMode } from '../../types/graph';
import { clusterMeta, getNodeColor, profile } from '../../data/profileMeta';
import { findTechItem, TechLogo } from '../../data/techStack';
import type { AdjacencyList } from '../../utils/graphHelpers';
import { ClusterIcon } from '../ui/ClusterIcon';
import { CodeforcesIcon, DiscordIcon, GitHubIcon, InstagramIcon, LinkedInIcon, TikTokIcon, XIcon } from '../ui/BrandIcons';

interface NodeDetailDrawerProps {
  node: GraphNode | null;
  adj: AdjacencyList;
  nodeById: Map<string, GraphNode>;
  theme: ThemeMode;
  isMobile: boolean;
  onClose: () => void;
  onSelectNode: (id: string) => void;
  onFindPath: (fromId: string) => void;
  onHoverNode?: (id: string | null) => void;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for insecure contexts / older browsers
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

/** Quick-contact icon row: direct social & mailto links + click-to-copy icon for Discord. */
function ContactCard() {
  const [discordCopied, setDiscordCopied] = useState(false);

  useEffect(() => {
    if (!discordCopied) return;
    const t = window.setTimeout(() => setDiscordCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [discordCopied]);

  const iconBtnClass =
    'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-400/50 bg-[#dfe2e8]/80 text-zinc-700 transition-colors hover:border-brand-500/50 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:border-brand-500/40 dark:hover:text-brand-400';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={profile.linkedin.url}
          target="_blank"
          rel="noopener noreferrer"
          className={iconBtnClass}
          aria-label="LinkedIn"
          title="LinkedIn"
        >
          <LinkedInIcon className="h-[18px] w-[18px]" />
        </a>

        <a
          href={profile.github.url}
          target="_blank"
          rel="noopener noreferrer"
          className={iconBtnClass}
          aria-label="GitHub"
          title="GitHub"
        >
          <GitHubIcon className="h-[18px] w-[18px]" />
        </a>

        <a
          href={profile.codeforces.url}
          target="_blank"
          rel="noopener noreferrer"
          className={iconBtnClass}
          aria-label="Codeforces"
          title="Codeforces"
        >
          <CodeforcesIcon className="h-[18px] w-[18px]" />
        </a>

        <a
          href={profile.instagram.url}
          target="_blank"
          rel="noopener noreferrer"
          className={iconBtnClass}
          aria-label="Instagram"
          title="Instagram"
        >
          <InstagramIcon className="h-[18px] w-[18px]" />
        </a>

        <a
          href={profile.x.url}
          target="_blank"
          rel="noopener noreferrer"
          className={iconBtnClass}
          aria-label="X"
          title="X"
        >
          <XIcon className="h-4 w-4" />
        </a>

        <a
          href={profile.tiktok.url}
          target="_blank"
          rel="noopener noreferrer"
          className={iconBtnClass}
          aria-label="TikTok"
          title="TikTok"
        >
          <TikTokIcon className="h-[18px] w-[18px]" />
        </a>

        <a
          href={`mailto:${profile.email}`}
          className={iconBtnClass}
          aria-label="Send email"
          title={`Email (${profile.email})`}
        >
          <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
        </a>

        <button
          type="button"
          onClick={async () => {
            if (await copyText(profile.discord.username)) setDiscordCopied(true);
          }}
          className={
            discordCopied
              ? 'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-brand-500 bg-brand-500/15 text-brand-600 dark:text-brand-400'
              : iconBtnClass
          }
          aria-label="Copy Discord username"
          title={discordCopied ? 'Discord copied!' : `Copy Discord (${profile.discord.username})`}
        >
          {discordCopied ? (
            <Check className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <DiscordIcon className="h-[18px] w-[18px]" />
          )}
        </button>
      </div>

      <span className="sr-only" aria-live="polite">
        {discordCopied ? 'Discord username copied to clipboard' : ''}
      </span>

      <div className="flex items-center gap-2 px-1 text-sm text-zinc-500 dark:text-zinc-400">
        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
        {profile.location}
      </div>
    </div>
  );
}

/** Glassmorphism side panel (bottom sheet on mobile) showing CV details + connected nodes. */
export default function NodeDetailDrawer({
  node,
  adj,
  nodeById,
  theme,
  isMobile,
  onClose,
  onSelectNode,
  onFindPath,
  onHoverNode,
}: NodeDetailDrawerProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [photoIdx, setPhotoIdx] = useState(0);

  const photos = useMemo(() => {
    if (!node) return [];
    if (node.gallery && node.gallery.length > 0) return node.gallery;
    if (node.image) return [{ src: node.image }];
    return [];
  }, [node]);

  useEffect(() => {
    setPhotoIdx(0);
  }, [node?.id]);

  const connections = useMemo(() => {
    if (!node) return { parents: [], children: [], cross: [] } as Record<string, { n: GraphNode; type: LinkType }[]>;
    const all = [...(adj.get(node.id)?.entries() ?? [])]
      .map(([id, type]) => ({ n: nodeById.get(id)!, type }))
      .filter((c) => c.n);
    const rank = { root: 0, cluster: 1, leaf: 2 } as const;
    const isParent = (c: { n: GraphNode; type: LinkType }) => c.type === 'hierarchy' && rank[c.n.kind] < rank[node.kind];
    return {
      parents: all.filter(isParent),
      children: all.filter((c) => c.type === 'hierarchy' && !isParent(c)),
      cross: all.filter((c) => c.type === 'cross').sort((a, b) => a.n.cluster.localeCompare(b.n.cluster)),
    };
  }, [node, adj, nodeById]);

  useEffect(() => {
    if (node) headingRef.current?.focus({ preventScroll: true });
  }, [node]);

  const showContact = node && (node.cluster === 'contact' || node.kind === 'root');
  const color = node ? getNodeColor(node, theme) : '#000';

  const variants = isMobile
    ? { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' } }
    : { initial: { x: '105%' }, animate: { x: 0 }, exit: { x: '105%' } };

  const renderList = (title: string, list: { n: GraphNode; type: LinkType }[]) =>
    list.length > 0 && (
      <section className="mt-5">
        <h3 className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {title}
          <span className="font-mono font-medium normal-case tracking-normal">{list.length}</span>
        </h3>
        <ul className="space-y-1">
          {list.map(({ n, type }) => {
            const c = getNodeColor(n, theme);
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => onSelectNode(n.id)}
                  onMouseEnter={() => onHoverNode?.(n.id)}
                  onMouseLeave={() => onHoverNode?.(null)}
                  onFocus={() => onHoverNode?.(n.id)}
                  onBlur={() => onHoverNode?.(null)}
                  className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-slate-900/5 dark:hover:bg-white/5"
                >
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c, boxShadow: `0 0 8px ${c}` }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-100">{n.label}</span>
                    <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                      {n.kind === 'leaf' ? n.subtitle ?? clusterMeta[n.cluster].label : clusterMeta[n.cluster].tagline}
                      {n.period ? ` · ${n.period}` : ''}
                    </span>
                  </span>
                  {type === 'cross' && (
                    <span className="hidden shrink-0 rounded-md border border-dashed border-slate-300 px-1.5 py-0.5 text-[10px] text-slate-500 sm:inline dark:border-white/15 dark:text-slate-400">
                      cross-link
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 dark:text-slate-600" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    );

  return (
    <AnimatePresence>
      {node && (
        <motion.aside
          key="drawer"
          aria-label={`Details: ${node.label}`}
          className={`glass-strong fixed z-40 flex flex-col overflow-hidden ${
            isMobile
              ? 'inset-x-0 bottom-0 max-h-[62dvh] rounded-t-3xl'
              : 'bottom-5 right-5 top-[5.5rem] w-[400px] rounded-3xl'
          }`}
          {...variants}
          transition={{ type: 'spring', stiffness: 340, damping: 34 }}
        >
          {isMobile && <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-slate-300 dark:bg-white/20" aria-hidden="true" />}

          {/* Header */}
          <div className="relative shrink-0 px-5 pb-4 pt-4 sm:px-6 sm:pt-6">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-60"
              style={{ background: `radial-gradient(120% 100% at 0% 0%, ${color}33, transparent 70%)` }}
              aria-hidden="true"
            />
            <div className="relative flex items-start justify-between gap-3">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{ backgroundColor: `${color}1f`, color }}
              >
                <ClusterIcon cluster={node.cluster} className="h-3.5 w-3.5" />
                {node.kind === 'root' ? 'Root' : clusterMeta[node.cluster].label}
                {node.kind === 'cluster' && ' · Cluster'}
              </span>
              <button type="button" onClick={onClose} className="hud-icon-btn -mr-2 -mt-1.5" aria-label="Close panel (Esc)">
                <X className="h-4 w-4" />
              </button>
            </div>

            {photos.length > 0 && photos[photoIdx] && (
              <div className="relative mt-3 overflow-hidden rounded-xl border border-slate-200/80 bg-zinc-950/90 dark:border-white/10">
                <img
                  src={`${import.meta.env.BASE_URL}${encodeURI(photos[photoIdx].src)}`}
                  alt={photos[photoIdx].caption ?? `${node.label} photo ${photoIdx + 1}`}
                  className={`aspect-[16/9] w-full object-cover ${
                    node.cluster === 'projects' ? 'object-top' : 'object-center'
                  }`}
                />
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
                      className="absolute left-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition-colors hover:bg-black/80"
                      aria-label="Previous photo"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
                      className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition-colors hover:bg-black/80"
                      aria-label="Next photo"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <span className="absolute bottom-2 right-2 rounded-full border border-white/15 bg-black/65 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-100 backdrop-blur-md">
                      {photoIdx + 1} / {photos.length}
                    </span>
                  </>
                )}
              </div>
            )}

            <h2
              ref={headingRef}
              tabIndex={-1}
              className="relative mt-3 text-xl font-semibold leading-snug text-slate-900 focus:outline-none dark:text-white"
            >
              {node.label}
            </h2>
            {node.subtitle && (
              <p className="relative mt-1 text-sm font-medium" style={{ color }}>
                {node.subtitle}
              </p>
            )}
            {node.role && (
              <p className="relative mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                Role: {node.role}
              </p>
            )}
            {node.organization && node.organization !== node.label && (
              <p className="relative mt-0.5 text-sm text-slate-600 dark:text-slate-300">{node.organization}</p>
            )}

            {(node.period || (node.location && node.kind === 'leaf')) && (
              <div className="relative mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                {node.period && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {node.period}
                  </span>
                )}
                {node.location && node.kind === 'leaf' && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {node.location}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Body */}
          <div className="scrollbar-thin flex-1 overflow-y-auto border-t border-slate-200/70 px-5 pb-6 pt-4 sm:px-6 dark:border-white/10">
            {node.description && node.description.length > 0 && (
              <ul className="space-y-2">
                {node.description.map((d) => (
                  <li key={d} className="flex gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    <span className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                    {d}
                  </li>
                ))}
              </ul>
            )}

            {node.techStack && node.techStack.length > 0 && (
              <section className="mt-4">
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tech Stack
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {node.techStack.map((techName) => {
                    const item = findTechItem(techName);
                    return (
                      <span
                        key={techName}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/60 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200"
                      >
                        {item && <TechLogo item={item} theme={theme} className="h-3.5 w-3.5 shrink-0" />}
                        <span>{item?.name ?? techName}</span>
                      </span>
                    );
                  })}
                </div>
              </section>
            )}

            {node.url && node.cluster !== 'contact' && (
              <a
                href={node.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand-500/35 bg-brand-500/12 px-3.5 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-500/20 dark:border-brand-400/35 dark:text-brand-300 dark:hover:bg-brand-500/25"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Visit Live Project
              </a>
            )}

            {showContact && (
              <section className={node.description?.length ? 'mt-5' : ''}>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Quick Contact
                </h3>
                <ContactCard />
              </section>
            )}

            {renderList(node.kind === 'root' ? 'Categories' : node.kind === 'cluster' ? 'Nodes in Category' : 'Parent Category', [
              ...(node.kind === 'leaf' ? connections.parents : connections.children),
            ])}
            {node.kind === 'cluster' && renderList('Connected To', connections.parents)}
            {renderList('Cross-Category Connections', connections.cross)}

            <button
              type="button"
              onClick={() => onFindPath(node.id)}
              className="mt-6 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 transition-colors hover:border-brand-400 hover:text-brand-600 dark:border-white/10 dark:text-slate-200 dark:hover:border-brand-400 dark:hover:text-brand-300"
            >
              <Route className="h-4 w-4" aria-hidden="true" />
              Find path from this node
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
