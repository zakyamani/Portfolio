import { useEffect, useMemo, useRef, useState, type ComponentType, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CornerDownLeft, Search, type LucideProps } from 'lucide-react';
import type { GraphNode, ThemeMode } from '../../types/graph';
import { clusterMeta } from '../../data/profileMeta';
import { searchNodes } from '../../utils/graphHelpers';
import { ClusterIcon } from '../ui/ClusterIcon';

export interface PaletteAction {
  id: string;
  label: string;
  keywords: string;
  icon: ComponentType<LucideProps>;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  nodes: GraphNode[];
  actions: PaletteAction[];
  onSelectNode: (id: string) => void;
  theme: ThemeMode;
}

type Item = { type: 'node'; node: GraphNode } | { type: 'action'; action: PaletteAction };

/** Ctrl+K command palette: fuzzy node search (camera flies to the node) + quick actions. */
export default function CommandPalette({ open, onClose, nodes, actions, onSelectNode, theme }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const nodeItems: Item[] = searchNodes(nodes, query, q ? 12 : 9).map((node) => ({ type: 'node', node }));
    const actionItems: Item[] = actions
      .filter((a) => !q || a.label.toLowerCase().includes(q) || a.keywords.toLowerCase().includes(q))
      .map((action) => ({ type: 'action', action }));
    return [...nodeItems, ...actionItems];
  }, [query, nodes, actions]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      const t = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  // Keep the active option in view.
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const choose = (item: Item | undefined) => {
    if (!item) return;
    onClose();
    if (item.type === 'node') onSelectNode(item.node.id);
    else item.action.run();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(items[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Tab') {
      e.preventDefault(); // keep focus trapped in the palette
    }
  };

  const firstActionIndex = items.findIndex((i) => i.type === 'action');

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-3 pt-[12vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search nodes"
            className="glass-strong w-full max-w-xl overflow-hidden rounded-2xl"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 dark:border-white/10">
              <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='Search nodes… (e.g. "ICPC", "C++", "Arkavidia")'
                className="h-14 w-full bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:ring-0 dark:text-white"
                role="combobox"
                aria-expanded="true"
                aria-controls="palette-list"
                aria-activedescendant={items[active] ? `palette-item-${active}` : undefined}
                aria-autocomplete="list"
                autoComplete="off"
                spellCheck={false}
              />
              <kbd className="kbd shrink-0">Esc</kbd>
            </div>

            <ul
              id="palette-list"
              ref={listRef}
              role="listbox"
              aria-label="Search results"
              className="scrollbar-thin max-h-[min(60vh,420px)] overflow-y-auto p-2"
            >
              {items.length === 0 && (
                <li className="px-3 py-10 text-center text-sm text-slate-500">
                  No nodes match “{query}”.
                </li>
              )}
              {items.map((item, index) => {
                const isActive = index === active;
                const header =
                  index === 0 && item.type === 'node'
                    ? query
                      ? 'Nodes'
                      : 'Explore'
                    : index === firstActionIndex
                      ? 'Quick Actions'
                      : null;
                return (
                  <li key={item.type === 'node' ? item.node.id : item.action.id} role="presentation">
                    {header && (
                      <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {header}
                      </p>
                    )}
                    <div
                      id={`palette-item-${index}`}
                      data-index={index}
                      role="option"
                      aria-selected={isActive}
                      onMouseMove={() => setActive(index)}
                      onClick={() => choose(item)}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${
                        isActive ? 'bg-brand-500/10 dark:bg-white/10' : ''
                      }`}
                    >
                      {item.type === 'node' ? (
                        <>
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                            style={{
                              backgroundColor: `${clusterMeta[item.node.cluster].color[theme]}1f`,
                              color: clusterMeta[item.node.cluster].color[theme],
                            }}
                          >
                            <ClusterIcon cluster={item.node.cluster} className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">
                              {item.node.label}
                            </span>
                            {item.node.subtitle && (
                              <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                                {item.node.subtitle}
                              </span>
                            )}
                          </span>
                          <span className="hidden shrink-0 text-[11px] text-slate-400 sm:block">
                            {clusterMeta[item.node.cluster].label}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900/5 text-slate-500 dark:bg-white/5 dark:text-slate-300">
                            <item.action.icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="flex-1 truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                            {item.action.label}
                          </span>
                        </>
                      )}
                      {isActive && <CornerDownLeft className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-4 border-t border-slate-200/80 px-4 py-2.5 text-[11px] text-slate-400 dark:border-white/10">
              <span className="flex items-center gap-1">
                <kbd className="kbd">↑</kbd>
                <kbd className="kbd">↓</kbd> navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="kbd">↵</kbd> select
              </span>
              <span className="flex items-center gap-1">
                <kbd className="kbd">Esc</kbd> close
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
