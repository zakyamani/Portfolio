import { useEffect, useMemo, useRef } from 'react';
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force';
import { graphLinks } from '../../data/graphLinks';
import { graphNodes } from '../../data/graphNodes';
import type { GraphLink, GraphNode, LinkType, ThemeMode } from '../../types/graph';
import { createGraphData, endpointId } from '../../utils/graphHelpers';
import { useWindowSize } from '../../hooks/useWindowSize';

interface InteractiveGraphBackdropProps {
  theme: ThemeMode;
  degrees: Map<string, number>;
  activeId: string | null;
  activeNeighbors: Set<string> | null;
}

interface SimVertex {
  id: string;
  kind: GraphNode['kind'];
  baseX: number;
  baseY: number;
  r: number;
  phase: number;
}

interface SimEdge {
  sourceIdx: number;
  targetIdx: number;
  sourceId: string;
  targetId: string;
  type: LinkType;
}

interface EdgeSpring {
  bx: number;
  by: number;
  vx: number;
  vy: number;
  ctrlT: number;
  lastSign: number;
}

interface OrangeWalker {
  mode: 'dwelling' | 'traveling';
  currentIdx: number;
  prevIdx: number;
  targetIdx: number;
  edgeIdx: number;
  /** 1 if traveling sourceIdx -> targetIdx, -1 if targetIdx -> sourceIdx */
  dir: 1 | -1;
  progress: number;
  dwell: number;
  speedPx: number;
}

/** Evaluates a quadratic Bezier point B(t) for t in [0, 1]. */
function bezierPoint(
  ax: number,
  ay: number,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  t: number,
): [number, number] {
  const mt = 1 - t;
  return [mt * mt * ax + 2 * mt * t * cx + t * t * bx, mt * mt * ay + 2 * mt * t * cy + t * t * by];
}

/**
 * Full-viewport interactive HTML5 Canvas knowledge-graph background for Classic CV:
 * 1. Thin, low-contrast graph geometry so foreground typography remains crisp.
 * 2. Autonomous orange signals that light up nodes and traverse across connecting edges.
 * 3. Elastic spring-damped Bezier bending when the cursor approaches any edge.
 */
export default function InteractiveGraphBackdrop({
  theme,
  degrees,
  activeId,
  activeNeighbors,
}: InteractiveGraphBackdropProps) {
  const { width, height } = useWindowSize();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Keep reactive props in refs so the 60fps animation loop reads them without restarting.
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const activeNeighborsRef = useRef(activeNeighbors);
  activeNeighborsRef.current = activeNeighbors;

  // Pre-compute normalized [0..1] force-directed layout once, then project cleanly to any viewport size.
  const baseTopology = useMemo(() => {
    const { nodes: simNodes, links: simLinks } = createGraphData(graphNodes, graphLinks);
    const byId = new Map(simNodes.map((n) => [n.id, n]));

    const sim = forceSimulation<GraphNode>(simNodes)
      .force(
        'link',
        forceLink<GraphNode, GraphLink>(simLinks)
          .id((d) => d.id)
          .distance((l) => {
            if (l.type === 'cross') return 165;
            const src = typeof l.source === 'object' ? l.source : byId.get(String(l.source));
            return src?.kind === 'root' ? 150 : 88;
          })
          .strength((l) => (l.type === 'cross' ? 0.08 : 0.6)),
      )
      .force(
        'charge',
        forceManyBody<GraphNode>()
          .strength((n) => (n.kind === 'root' ? -920 : n.kind === 'cluster' ? -480 : -240))
          .distanceMax(680),
      )
      .force('x', forceX<GraphNode>(0).strength(0.045))
      .force('y', forceY<GraphNode>(0).strength(0.068))
      .force(
        'collide',
        forceCollide<GraphNode>((n) => (n.kind === 'root' ? 34 : n.kind === 'cluster' ? 26 : 18)).strength(0.95),
      )
      .stop();

    for (let i = 0; i < 260; i++) sim.tick();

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
    const spanX = Math.max(maxX - minX, 1);
    const spanY = Math.max(maxY - minY, 1);

    const idxById = new Map<string, number>();
    const normNodes = simNodes.map((n, idx) => {
      idxById.set(n.id, idx);
      const deg = degrees.get(n.id) ?? 1;
      const r =
        n.kind === 'root'
          ? 4.8
          : n.kind === 'cluster'
            ? 3.8
            : 2.2 + Math.min(2.2, Math.sqrt(Math.max(deg - 1, 0)) * 0.65);
      return {
        id: n.id,
        kind: n.kind,
        nx: ((n.x ?? 0) - minX) / spanX,
        ny: ((n.y ?? 0) - minY) / spanY,
        r,
        phase: (idx * 2.39996) % (Math.PI * 2),
      };
    });

    const edges: SimEdge[] = [];
    const outgoing: { neighborIdx: number; edgeIdx: number; dir: 1 | -1 }[][] = normNodes.map(() => []);

    for (const l of simLinks) {
      const sId = endpointId(l.source);
      const tId = endpointId(l.target);
      const sIdx = idxById.get(sId);
      const tIdx = idxById.get(tId);
      if (sIdx === undefined || tIdx === undefined) continue;
      const edgeIdx = edges.length;
      edges.push({
        sourceIdx: sIdx,
        targetIdx: tIdx,
        sourceId: sId,
        targetId: tId,
        type: l.type,
      });
      outgoing[sIdx].push({ neighborIdx: tIdx, edgeIdx, dir: 1 });
      outgoing[tIdx].push({ neighborIdx: sIdx, edgeIdx, dir: -1 });
    }

    return { normNodes, edges, outgoing, idxById };
  }, [degrees]);

  const viewportVertices = useMemo<SimVertex[]>(() => {
    const padX = Math.max(36, Math.min(76, width * 0.048));
    const padTop = 74;
    const padBottom = 44;
    const usableW = Math.max(width - padX * 2, 200);
    const usableH = Math.max(height - padTop - padBottom, 200);

    return baseTopology.normNodes.map((n) => ({
      id: n.id,
      kind: n.kind,
      baseX: padX + n.nx * usableW,
      baseY: padTop + n.ny * usableH,
      r: n.r,
      phase: n.phase,
    }));
  }, [baseTopology.normNodes, width, height]);

  const verticesRef = useRef(viewportVertices);
  verticesRef.current = viewportVertices;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { edges, outgoing, idxById } = baseTopology;
    const nodeCount = baseTopology.normNodes.length;

    const springs: EdgeSpring[] = edges.map(() => ({
      bx: 0,
      by: 0,
      vx: 0,
      vy: 0,
      ctrlT: 0.5,
      lastSign: 1,
    }));

    const nodeEnergy = new Float32Array(nodeCount);

    // Seed 6 orange walkers distributed across distinct hubs/clusters
    const seedIds = ['zaky-amani', 'itb', 'mathematics', 'competitive-programming', 'icpc-2026', 'alkausar'];
    const walkers: OrangeWalker[] = seedIds.map((id, i) => {
      const startIdx = idxById.get(id) ?? i % nodeCount;
      nodeEnergy[startIdx] = 0.85;
      return {
        mode: 'dwelling',
        currentIdx: startIdx,
        prevIdx: -1,
        targetIdx: startIdx,
        edgeIdx: 0,
        dir: 1,
        progress: 0,
        dwell: 0.15 + i * 0.28,
        speedPx: 135 + (i % 3) * 26,
      };
    });

    const pointer = { x: -9999, y: -9999, active: false };

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('blur', onPointerLeave);

    let raf = 0;
    let lastTs = performance.now();

    const pickNextHop = (w: OrangeWalker) => {
      const options = outgoing[w.currentIdx];
      if (!options || options.length === 0) {
        w.dwell = 0.6;
        return;
      }
      // Prefer moving forward to a node we didn't just come from
      const forward = options.filter((o) => o.neighborIdx !== w.prevIdx);
      const pool = forward.length > 0 && Math.random() < 0.86 ? forward : options;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      w.prevIdx = w.currentIdx;
      w.targetIdx = chosen.neighborIdx;
      w.edgeIdx = chosen.edgeIdx;
      w.dir = chosen.dir;
      w.progress = 0;
      w.mode = 'traveling';
    };

    const frame = (now: number) => {
      const dt = Math.min(0.035, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const timeSec = now / 1000;

      const verts = verticesRef.current;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Compute current gently-breathing vertex coordinates
      const curX = new Float32Array(nodeCount);
      const curY = new Float32Array(nodeCount);
      for (let i = 0; i < nodeCount; i++) {
        const v = verts[i];
        curX[i] = v.baseX + Math.sin(timeSec * 0.45 + v.phase) * 3.5;
        curY[i] = v.baseY + Math.cos(timeSec * 0.38 + v.phase * 1.3) * 3.5;
      }

      const dark = themeRef.current === 'dark';
      const actId = activeIdRef.current;
      const actNbs = activeNeighborsRef.current;
      const orangeRgb = dark ? '249, 115, 22' : '234, 88, 12';
      const neutralRgb = dark ? '244, 244, 245' : '24, 24, 27';

      // ── 1. Update edge cursor-bending springs & cache control points ──
      const ctrlX = new Float32Array(edges.length);
      const ctrlY = new Float32Array(edges.length);
      const bendAmount = new Float32Array(edges.length);
      const INFLUENCE_R = 135;

      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const sp = springs[i];
        const x1 = curX[e.sourceIdx];
        const y1 = curY[e.sourceIdx];
        const x2 = curX[e.targetIdx];
        const y2 = curY[e.targetIdx];
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy);

        let tx = 0;
        let ty = 0;
        let targetT = 0.5;

        if (pointer.active && len > 14) {
          const tRaw = ((pointer.x - x1) * dx + (pointer.y - y1) * dy) / (len * len);
          if (tRaw > -0.08 && tRaw < 1.08) {
            const tClamped = Math.max(0.04, Math.min(0.96, tRaw));
            const qx = x1 + tClamped * dx;
            const qy = y1 + tClamped * dy;
            const dist = Math.hypot(qx - pointer.x, qy - pointer.y);

            if (dist < INFLUENCE_R) {
              const nx = -dy / len;
              const ny = dx / len;
              const signedSide = (qx - pointer.x) * nx + (qy - pointer.y) * ny;
              const sign = Math.abs(signedSide) > 3 ? (signedSide >= 0 ? 1 : -1) : sp.lastSign;
              sp.lastSign = sign;

              const u = 1 - dist / INFLUENCE_R;
              const smooth = u * u * (3 - 2 * u);
              const interior = Math.sin(Math.PI * Math.max(0.08, Math.min(0.92, tClamped)));
              const taper = Math.pow(interior, 0.55);
              // Control point offset (~2x apex deflection for quadratic Bezier)
              const maxApex = Math.min(42, len * 0.34);
              const offset = maxApex * 1.95 * smooth * taper;

              tx = nx * sign * offset;
              ty = ny * sign * offset;
              targetT = 0.5 + (Math.max(0.2, Math.min(0.8, tClamped)) - 0.5) * 0.65;
            }
          }
        }

        // Under-damped spring for tactile elastic curve & snap-back
        const stiffness = 195;
        const damping = 16.5;
        const ax = (tx - sp.bx) * stiffness - sp.vx * damping;
        const ay = (ty - sp.by) * stiffness - sp.vy * damping;
        sp.vx += ax * dt;
        sp.vy += ay * dt;
        sp.bx += sp.vx * dt;
        sp.by += sp.vy * dt;
        sp.ctrlT += (targetT - sp.ctrlT) * Math.min(1, dt * 14);

        ctrlX[i] = x1 + sp.ctrlT * dx + sp.bx;
        ctrlY[i] = y1 + sp.ctrlT * dy + sp.by;
        bendAmount[i] = Math.min(1, Math.hypot(sp.bx, sp.by) / 48);
      }

      // ── 2. Update autonomous orange walkers & node orange energy ──
      for (let i = 0; i < nodeCount; i++) {
        nodeEnergy[i] *= Math.exp(-dt * 0.9);
        if (actId) {
          const id = verts[i].id;
          if (id === actId) nodeEnergy[i] = Math.max(nodeEnergy[i], 0.95);
          else if (actNbs?.has(id)) nodeEnergy[i] = Math.max(nodeEnergy[i], 0.5);
        }
      }

      for (const walker of walkers) {
        if (walker.mode === 'dwelling') {
          nodeEnergy[walker.currentIdx] = Math.min(1, nodeEnergy[walker.currentIdx] + dt * 4.2);
          walker.dwell -= dt;
          if (walker.dwell <= 0) {
            pickNextHop(walker);
          }
        } else {
          const e = edges[walker.edgeIdx];
          const len = Math.max(
            40,
            Math.hypot(curX[e.targetIdx] - curX[e.sourceIdx], curY[e.targetIdx] - curY[e.sourceIdx]),
          );
          walker.progress += (walker.speedPx / len) * dt;

          // Pre-warm destination node as the orange signal nears arrival
          if (walker.progress > 0.75) {
            const arriveFactor = (walker.progress - 0.75) / 0.25;
            nodeEnergy[walker.targetIdx] = Math.max(nodeEnergy[walker.targetIdx], arriveFactor * 0.75);
          }

          if (walker.progress >= 1) {
            walker.currentIdx = walker.targetIdx;
            walker.progress = 0;
            walker.mode = 'dwelling';
            walker.dwell = 0.3 + Math.random() * 0.45;
            nodeEnergy[walker.currentIdx] = 1;
          }
        }
      }

      // ── 3. Draw thin curved edges ──
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const x1 = curX[e.sourceIdx];
        const y1 = curY[e.sourceIdx];
        const x2 = curX[e.targetIdx];
        const y2 = curY[e.targetIdx];
        const cx = ctrlX[i];
        const cy = ctrlY[i];
        const bend = bendAmount[i];

        const incident = actId !== null && (e.sourceId === actId || e.targetId === actId);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);

        if (incident || bend > 0.04) {
          const alpha = incident
            ? Math.max(0.22, bend * 0.3)
            : (dark ? 0.075 : 0.085) + bend * (dark ? 0.22 : 0.24);
          ctx.strokeStyle = `rgba(${orangeRgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.85 + bend * 0.65 + (incident ? 0.3 : 0);
        } else if (e.type === 'cross') {
          ctx.strokeStyle = `rgba(${orangeRgb}, ${dark ? 0.08 : 0.095})`;
          ctx.lineWidth = 0.85;
        } else {
          ctx.strokeStyle = `rgba(${neutralRgb}, ${dark ? 0.065 : 0.075})`;
          ctx.lineWidth = 0.85;
        }

        if (e.type === 'cross') ctx.setLineDash([3.5, 4.5]);
        else ctx.setLineDash([]);

        ctx.stroke();
      }
      ctx.setLineDash([]);

      // ── 4. Draw traveling orange signals along the exact curved Bezier edges ──
      for (const walker of walkers) {
        if (walker.mode !== 'traveling') continue;
        const e = edges[walker.edgeIdx];
        const forward = walker.dir === 1;
        const ax = forward ? curX[e.sourceIdx] : curX[e.targetIdx];
        const ay = forward ? curY[e.sourceIdx] : curY[e.targetIdx];
        const bx = forward ? curX[e.targetIdx] : curX[e.sourceIdx];
        const by = forward ? curY[e.targetIdx] : curY[e.sourceIdx];
        const cx = ctrlX[walker.edgeIdx];
        const cy = ctrlY[walker.edgeIdx];

        // Tapered comet trail along the Bezier curve
        const tailSpan = 0.26;
        const steps = 7;
        const tStart = Math.max(0, walker.progress - tailSpan);
        const tEnd = Math.min(1, walker.progress);

        if (tEnd > tStart) {
          for (let s = 0; s < steps; s++) {
            const u0 = tStart + ((tEnd - tStart) * s) / steps;
            const u1 = tStart + ((tEnd - tStart) * (s + 1)) / steps;
            const [p0x, p0y] = bezierPoint(ax, ay, cx, cy, bx, by, u0);
            const [p1x, p1y] = bezierPoint(ax, ay, cx, cy, bx, by, u1);
            const frac = (s + 1) / steps;

            ctx.beginPath();
            ctx.moveTo(p0x, p0y);
            ctx.lineTo(p1x, p1y);
            ctx.strokeStyle = `rgba(${orangeRgb}, ${(frac * frac * (dark ? 0.42 : 0.46)).toFixed(3)})`;
            ctx.lineWidth = 0.9 + frac * 0.9;
            ctx.stroke();
          }
        }

        // Glowing spark head
        const [hx, hy] = bezierPoint(ax, ay, cx, cy, bx, by, tEnd);
        const sparkGlow = ctx.createRadialGradient(hx, hy, 0.5, hx, hy, 9);
        sparkGlow.addColorStop(0, `rgba(${orangeRgb}, ${dark ? 0.36 : 0.34})`);
        sparkGlow.addColorStop(1, `rgba(${orangeRgb}, 0)`);
        ctx.fillStyle = sparkGlow;
        ctx.beginPath();
        ctx.arc(hx, hy, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${orangeRgb}, ${dark ? 0.72 : 0.76})`;
        ctx.beginPath();
        ctx.arc(hx, hy, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // ── 5. Draw vertices with dynamic orange node glow ──
      for (let i = 0; i < nodeCount; i++) {
        const v = verts[i];
        const x = curX[i];
        const y = curY[i];
        const energy = nodeEnergy[i];
        const isHub = v.kind === 'root' || v.kind === 'cluster';

        if (energy > 0.03) {
          // Soft orange radial aura on active/visited nodes
          const glowR = v.r * 3.8 + energy * 10;
          const grad = ctx.createRadialGradient(x, y, v.r * 0.4, x, y, glowR);
          grad.addColorStop(0, `rgba(${orangeRgb}, ${(energy * (dark ? 0.25 : 0.22)).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${orangeRgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, glowR, 0, Math.PI * 2);
          ctx.fill();

          // Concentric orange pulse ring
          ctx.beginPath();
          ctx.arc(x, y, v.r + 3.2 + energy * 2.4, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${orangeRgb}, ${(energy * (dark ? 0.34 : 0.38)).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        } else if (isHub) {
          ctx.beginPath();
          ctx.arc(x, y, v.r + 3.8, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${orangeRgb}, ${dark ? 0.1 : 0.12})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }

        // Base neutral dot + orange blend when energized
        ctx.beginPath();
        ctx.arc(x, y, v.r + energy * 0.9, 0, Math.PI * 2);
        if (energy > 0.03) {
          ctx.fillStyle = `rgba(${orangeRgb}, ${(0.22 + energy * 0.52).toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(${neutralRgb}, ${dark ? 0.11 : 0.13})`;
        }
        ctx.fill();
      }

      raf = window.requestAnimationFrame(frame);
    };

    raf = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
    };
  }, [baseTopology]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 h-full w-full select-none"
    />
  );
}
