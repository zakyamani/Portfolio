import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileText, Moon, Network, RotateCcw, Route, Sun } from 'lucide-react';
import GraphCanvas, { type GraphCanvasHandle } from './components/graph/GraphCanvas';
import GraphControls from './components/graph/GraphControls';
import PathFinderModal from './components/graph/PathFinderModal';
import TopNavbar, { cvHref } from './components/hud/TopNavbar';
import CommandPalette, { type PaletteAction } from './components/hud/CommandPalette';
import NodeDetailDrawer from './components/hud/NodeDetailDrawer';
import BfsLoadingScreen from './components/hud/BfsLoadingScreen';
import ClassicResumeView from './components/classic/ClassicResumeView';
import { graphNodes } from './data/graphNodes';
import { graphLinks } from './data/graphLinks';
import { profile } from './data/profileMeta';
import { useGraphInteraction } from './hooks/useGraphInteraction';
import { useTheme } from './hooks/useTheme';
import { isMobileWidth, useWindowSize } from './hooks/useWindowSize';
import { buildAdjacency, computeDegrees, createGraphData, indexNodes } from './utils/graphHelpers';
import { buildBackdropLayout, settleGraphData, type BackdropLayout } from './utils/backdropLayout';
import type { ClusterFilter, ViewMode } from './types/graph';

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

function getViewFromLocation(): ViewMode {
  if (typeof window === 'undefined') return 'classic';
  const raw = window.location.pathname.replace(/\/+$/, '');
  const rel = BASE_PATH && raw.startsWith(BASE_PATH) ? raw.slice(BASE_PATH.length) : raw;
  return rel === '/graph' ? 'graph' : 'classic';
}

function getPathForView(v: ViewMode): string {
  return v === 'graph' ? `${BASE_PATH}/graph` : `${BASE_PATH}/`;
}

export default function App() {
  const { theme, toggleTheme, accent, setAccent } = useTheme();
  const { width, height } = useWindowSize();
  const isMobile = isMobileWidth(width);
  const reducedMotion = useReducedMotion();

  const [view, setView] = useState<ViewMode>(() => getViewFromLocation());
  const [filter, setFilter] = useState<ClusterFilter>('all');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pathFinderOpen, setPathFinderOpen] = useState(false);
  const [pathFinderSource, setPathFinderSource] = useState<string | null>(null);
  const pendingPathSwitchRef = useRef(false);

  // BFS loading screen: plays on initial page load and whenever switching between Home (/) & Graph (/graph)
  const [loader, setLoader] = useState<{
    active: boolean;
    runId: number;
    mode: 'initial' | 'switch';
    fromView: ViewMode;
    targetView: ViewMode;
  }>(() => {
    const initial = getViewFromLocation();
    return {
      active: true,
      runId: 1,
      mode: 'initial',
      fromView: initial,
      targetView: initial,
    };
  });
  const pendingSwitchRef = useRef<{ nextView: ViewMode; afterMount?: () => void } | null>(null);

  const canvasRef = useRef<GraphCanvasHandle>(null);

  // Build & pre-settle mutable simulation graph once using Graph Mode's exact forces,
  // so Classic CV backdrop, BFS loading screen, and Graph Mode share identical coordinates from frame 0.
  const simData = useMemo(() => {
    const data = createGraphData(graphNodes, graphLinks);
    settleGraphData(data);
    return data;
  }, []);
  const adj = useMemo(() => buildAdjacency(graphNodes, graphLinks), []);
  const degrees = useMemo(() => computeDegrees(adj), [adj]);
  const nodeById = useMemo(() => indexNodes(graphNodes), []);
  const hubs = useMemo(
    () => new Set(graphNodes.filter((n) => n.kind === 'root' || n.kind === 'cluster').map((n) => n.id)),
    [],
  );

  // Shared layout synced from Graph Mode node positions into Background Graph & BFS Loading Screen
  const [backdropLayout, setBackdropLayout] = useState<BackdropLayout>(() =>
    buildBackdropLayout(simData.nodes, graphLinks),
  );
  const syncBackdropLayout = useCallback(() => {
    setBackdropLayout(buildBackdropLayout(simData.nodes, graphLinks));
  }, [simData]);

  const { setHoveredId, selectedId, setSelectedId, path, setPath, clearPath, pathEdges, focus } =
    useGraphInteraction(adj);

  const selectedNode = selectedId ? (nodeById.get(selectedId) ?? null) : null;

  const flushPendingSwitch = useCallback(() => {
    const pending = pendingSwitchRef.current;
    if (!pending) return;
    pendingSwitchRef.current = null;
    setView(pending.nextView);
    if (pending.afterMount) {
      window.setTimeout(pending.afterMount, 140);
    }
  }, []);

  /** Transitions to another page/route (/ or /graph) with a smooth zoom-in into the BFS loading screen, then zoom-out. */
  const switchView = useCallback(
    (nextView: ViewMode, afterMount?: () => void, pushHistory = true) => {
      if (nextView === view) {
        afterMount?.();
        return;
      }
      // Capture exact live node positions right before leaving Graph Mode
      if (view === 'graph') {
        syncBackdropLayout();
      }
      if (pushHistory && typeof window !== 'undefined') {
        const nextUrl = getPathForView(nextView);
        if (window.location.pathname !== nextUrl) {
          window.history.pushState({ view: nextView }, '', nextUrl);
        }
      }
      pendingSwitchRef.current = { nextView, afterMount };
      setLoader((prev) => ({
        active: true,
        runId: prev.runId + 1,
        mode: 'switch',
        fromView: view,
        targetView: nextView,
      }));
    },
    [view, syncBackdropLayout],
  );

  // Keep page title and browser Back/Forward navigation synced with / and /graph routes.
  useEffect(() => {
    document.title = view === 'graph' ? `Graph — ${profile.name}` : `${profile.name} — Portfolio`;
  }, [view]);

  useEffect(() => {
    const onPopState = () => {
      const next = getViewFromLocation();
      switchView(next, undefined, false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [switchView]);

  const handleLoaderComplete = useCallback(() => {
    flushPendingSwitch();
    setLoader((prev) => (prev.active ? { ...prev, active: false } : prev));
  }, [flushPendingSwitch]);

  // Focus a node: ensures filter reveals it, switches to graph view (with BFS loader) if needed, selects & moves camera.
  const navigateToNode = useCallback(
    (id: string) => {
      const target = nodeById.get(id);
      if (!target) return;
      if (filter !== 'all' && target.kind !== 'root' && target.cluster !== filter) {
        setFilter('all');
      }
      setSelectedId(id);
      if (view !== 'graph') {
        switchView('graph', () => canvasRef.current?.focusNode(id));
      } else {
        canvasRef.current?.focusNode(id);
      }
    },
    [nodeById, filter, view, setSelectedId, switchView],
  );

  const openPathFinderFrom = useCallback((fromId?: string) => {
    setPathFinderSource(fromId ?? null);
    setPathFinderOpen(true);
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd+K (search), Esc (close drawer / clear path).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (loader.active) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (e.key === 'Escape' && !paletteOpen && !pathFinderOpen) {
        if (selectedId) setSelectedId(null);
        else if (path) clearPath();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loader.active, paletteOpen, pathFinderOpen, selectedId, setSelectedId, path, clearPath]);

  const paletteActions = useMemo<PaletteAction[]>(
    () => [
      {
        id: 'act-pathfinder',
        label: 'Open Shortest Path Finder (BFS)',
        keywords: 'path finder bfs dijkstra shortest route algorithm',
        icon: Route,
        run: () => openPathFinderFrom(selectedId ?? undefined),
      },
      {
        id: 'act-view',
        label: view === 'graph' ? 'Switch to Classic CV Mode' : 'Switch to Interactive Graph Mode',
        keywords: 'view mode cv classic resume graph layout',
        icon: view === 'graph' ? FileText : Network,
        run: () => switchView(view === 'graph' ? 'classic' : 'graph'),
      },
      {
        id: 'act-theme',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        keywords: 'theme dark light appearance color',
        icon: theme === 'dark' ? Sun : Moon,
        run: toggleTheme,
      },
      {
        id: 'act-reset',
        label: 'Reset graph layout & camera',
        keywords: 'reset center fit camera zoom',
        icon: RotateCcw,
        run: () => {
          setFilter('all');
          clearPath();
          setSelectedId(null);
          switchView('graph', () => canvasRef.current?.reset());
        },
      },
      {
        id: 'act-download',
        label: 'Download CV (PDF)',
        keywords: 'download cv resume pdf',
        icon: Download,
        run: () => {
          const a = document.createElement('a');
          a.href = cvHref;
          a.download = profile.cvFileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        },
      },
    ],
    [view, theme, toggleTheme, openPathFinderFrom, selectedId, clearPath, setSelectedId, switchView],
  );

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <BfsLoadingScreen
        active={loader.active}
        runId={loader.runId}
        mode={loader.mode}
        fromView={loader.fromView}
        targetView={loader.targetView}
        layout={backdropLayout}
        theme={theme}
        accent={accent}
        onEntered={flushPendingSwitch}
        onComplete={handleLoaderComplete}
      />

      <TopNavbar
        view={view}
        onViewChange={(v) => switchView(v)}
        theme={theme}
        onToggleTheme={toggleTheme}
        accent={accent}
        onAccentChange={setAccent}
      />

      {view === 'graph' ? (
        <>
          <GraphCanvas
            ref={canvasRef}
            data={simData}
            width={width}
            height={height}
            theme={theme}
            accent={accent}
            degrees={degrees}
            focus={focus}
            selectedId={selectedId}
            path={path}
            pathEdges={pathEdges}
            filter={filter}
            reducedMotion={reducedMotion}
            isMobile={isMobile}
            keyboardEnabled={!paletteOpen && !pathFinderOpen && !loader.active}
            onHover={setHoveredId}
            onSelect={setSelectedId}
            onLayoutChange={syncBackdropLayout}
          />

          {/* Quick mobile prompt to switch to Classic CV view on small screens */}
          {isMobile && !selectedNode && (
            <div className="pointer-events-none fixed inset-x-3 top-20 z-20 flex justify-center sm:top-[5.25rem]">
              <button
                type="button"
                onClick={() => switchView('classic')}
                className="glass pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <FileText className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
                View summary in Classic CV
              </button>
            </div>
          )}

          <GraphControls
            filter={filter}
            onFilterChange={(f) => {
              setFilter(f);
              if (f !== 'all') clearPath();
            }}
            onZoomIn={() => canvasRef.current?.zoomIn()}
            onZoomOut={() => canvasRef.current?.zoomOut()}
            onFit={() => canvasRef.current?.fit()}
            onReset={() => {
              clearPath();
              setSelectedId(null);
              canvasRef.current?.reset();
            }}
            onOpenPathFinder={() => openPathFinderFrom(selectedId ?? undefined)}
            pathActive={!!(path && path.length)}
            onClearPath={clearPath}
            theme={theme}
            accent={accent}
          />

          <NodeDetailDrawer
            node={selectedNode}
            adj={adj}
            nodeById={nodeById}
            theme={theme}
            isMobile={isMobile}
            onClose={() => setSelectedId(null)}
            onSelectNode={navigateToNode}
            onFindPath={(fromId) => openPathFinderFrom(fromId)}
            onHoverNode={setHoveredId}
          />
        </>
      ) : (
        <div className="h-full select-text">
          <ClassicResumeView
            theme={theme}
            accent={accent}
            adj={adj}
            backdropLayout={backdropLayout}
            onOpenInGraph={navigateToNode}
          />
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        nodes={graphNodes}
        actions={paletteActions}
        onSelectNode={navigateToNode}
        theme={theme}
      />

      <PathFinderModal
        open={pathFinderOpen}
        onClose={() => {
          setPathFinderOpen(false);
          if (pendingPathSwitchRef.current) {
            pendingPathSwitchRef.current = false;
            switchView('graph');
          }
        }}
        nodes={graphNodes}
        adj={adj}
        hubs={hubs}
        initialSource={pathFinderSource}
        theme={theme}
        onPathFound={(found) => {
          if (found && filter !== 'all') setFilter('all');
          setSelectedId(null);
          setPath(found);
          if (found && view !== 'graph') {
            pendingPathSwitchRef.current = true;
          }
        }}
      />
    </div>
  );
}
