import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, ExternalLink, Network, X } from 'lucide-react';
import { findTechItem, TechLogo } from '../../data/techStack';
import type { GraphNode, ThemeMode } from '../../types/graph';

interface ProjectDetailModalProps {
  project: GraphNode | null;
  theme: ThemeMode;
  onClose: () => void;
  onOpenInGraph: (id: string) => void;
}

export default function ProjectDetailModal({
  project,
  theme,
  onClose,
  onOpenInGraph,
}: ProjectDetailModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const photos = useMemo(() => {
    if (!project) return [];
    if (project.gallery && project.gallery.length > 0) return project.gallery;
    if (project.image) return [{ src: project.image }];
    return [];
  }, [project]);

  useEffect(() => {
    setActiveIndex(0);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % photos.length);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, photos.length, onClose]);

  const currentPhoto = photos[activeIndex];
  const cleanUrl = project?.url ? project.url.replace(/^https?:\/\//, '').replace(/\/+$/, '') : null;

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key="project-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-6"
        >
          <motion.div
            key={project.id}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-strong scrollbar-thin relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-zinc-300/80 shadow-2xl dark:border-white/12"
          >
            {/* Sticky top bar */}
            <div className="flex items-start justify-between gap-4 border-b border-zinc-300/65 px-5 py-4 sm:px-6 dark:border-white/10">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="project-modal-title"
                    className="text-lg font-bold tracking-tight text-zinc-950 sm:text-xl dark:text-zinc-50"
                  >
                    {project.label}
                  </h2>
                  {project.role && (
                    <span className="inline-flex items-center rounded-md border border-brand-500/35 bg-brand-500/12 px-2.5 py-0.5 font-mono text-xs font-medium text-brand-700 dark:text-brand-300">
                      Role: {project.role}
                    </span>
                  )}
                </div>
                {project.subtitle && (
                  <p className="mt-0.5 text-sm font-medium text-zinc-600 dark:text-zinc-400">{project.subtitle}</p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="hud-icon-btn -mr-1.5 -mt-1 shrink-0"
                aria-label="Close project detail"
                title="Close (Esc)"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
              {/* Interactive Photo Gallery */}
              {photos.length > 0 && currentPhoto && (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-2xl border border-zinc-300/80 bg-zinc-950 dark:border-white/10">
                    <img
                      src={`${import.meta.env.BASE_URL}${currentPhoto.src}`}
                      alt={currentPhoto.caption ?? `${project.label} screenshot ${activeIndex + 1}`}
                      className="aspect-[16/9] w-full object-contain bg-zinc-950"
                    />

                    {photos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setActiveIndex((i) => (i - 1 + photos.length) % photos.length)}
                          className="absolute left-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition-colors hover:bg-black/80"
                          aria-label="Previous image"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveIndex((i) => (i + 1) % photos.length)}
                          className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition-colors hover:bg-black/80"
                          aria-label="Next image"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                        <span className="absolute bottom-3 right-3 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-100 backdrop-blur-md">
                          {activeIndex + 1} / {photos.length}
                        </span>
                      </>
                    )}
                  </div>

                  {currentPhoto.caption && (
                    <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{currentPhoto.caption}</p>
                  )}

                  {photos.length > 1 && (
                    <div className="flex gap-2.5 overflow-x-auto pb-1">
                      {photos.map((photo, idx) => {
                        const isSelected = idx === activeIndex;
                        return (
                          <button
                            key={photo.src}
                            type="button"
                            onClick={() => setActiveIndex(idx)}
                            className={`relative shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                              isSelected
                                ? 'border-brand-500 ring-2 ring-brand-500/25'
                                : 'border-zinc-300/80 opacity-70 hover:opacity-100 dark:border-white/10'
                            }`}
                            aria-label={`View screenshot ${idx + 1}`}
                            aria-current={isSelected ? 'true' : undefined}
                          >
                            <img
                              src={`${import.meta.env.BASE_URL}${photo.src}`}
                              alt={`${project.label} thumbnail ${idx + 1}`}
                              className="h-14 w-24 object-cover object-top bg-zinc-950 sm:h-16 sm:w-28"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Project Description */}
              {project.description && project.description.length > 0 && (
                <section>
                  <h3 className="mb-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                    Overview
                  </h3>
                  <ul className="space-y-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {project.description.map((d) => (
                      <li key={d} className="flex gap-2.5">
                        <span className="font-mono text-brand-600 dark:text-brand-400" aria-hidden="true">
                          –
                        </span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Tech Stack with Logos */}
              {project.techStack && project.techStack.length > 0 && (
                <section>
                  <h3 className="mb-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                    Tech Stack
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {project.techStack.map((techName) => {
                      const item = findTechItem(techName);
                      const chipClass =
                        'inline-flex items-center gap-2 rounded-xl border border-zinc-300/85 bg-[#dfe2e8]/75 px-3 py-1.5 font-mono text-xs font-medium text-zinc-800 transition-colors hover:border-brand-500/50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200';

                      if (item?.nodeId) {
                        return (
                          <button
                            key={techName}
                            type="button"
                            onClick={() => onOpenInGraph(item.nodeId!)}
                            className={chipClass}
                            title={`Open ${item.name} in 2D graph`}
                          >
                            <TechLogo item={item} theme={theme} className="h-4 w-4 shrink-0" />
                            <span>{item.name}</span>
                          </button>
                        );
                      }

                      return (
                        <span key={techName} className={chipClass}>
                          {item && <TechLogo item={item} theme={theme} className="h-4 w-4 shrink-0" />}
                          <span>{item?.name ?? techName}</span>
                        </span>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>

            {/* Footer actions */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-zinc-300/65 px-5 py-3.5 sm:px-6 dark:border-white/10">
              <button
                type="button"
                onClick={() => onOpenInGraph(project.id)}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-300/85 bg-[#dfe2e8]/75 px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:border-brand-500/50 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:text-brand-400"
              >
                <Network className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Explore in 2D Graph</span>
              </button>

              {project.url && (
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-brand-500/40 bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-brand-600 dark:bg-brand-500 dark:hover:bg-brand-400"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{cleanUrl ? `Visit ${cleanUrl}` : 'Visit Live Project'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
