import { useEffect, useMemo, useRef, useState } from "react";
import { Card, EmptyState, Skeleton } from "../../components/ui";
import { useNetwork } from "./hooks";
import type { GraphNode, NodeType } from "../../lib/types";

/**
 * Force-directed fraud actor/campaign network. A tiny self-contained physics
 * simulation (charge repulsion + link springs + centering) positions the nodes;
 * no graph library needed. Category/region hubs pull related vectors together,
 * so coordinated campaigns show up as visible clusters.
 */

const W = 760;
const H = 480;

const TYPE_COLOR: Record<NodeType, string> = {
  vector: "#059669",
  category: "#6366f1",
  region: "#d97706",
};

const TYPE_LABEL: Record<NodeType, string> = {
  vector: "Number / link",
  category: "Scam type",
  region: "Region",
};

interface SimNode extends GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fx?: number | null;
  fy?: number | null;
}

export function ActorNetwork() {
  const { data, isLoading } = useNetwork();
  const net = data?.data;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const nodesRef = useRef<SimNode[]>([]);
  const [, setTick] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const dragId = useRef<string | null>(null);

  // adjacency for hover highlighting
  const neighbours = useMemo(() => {
    const m = new Map<string, Set<string>>();
    net?.edges.forEach((e) => {
      (m.get(e.source) ?? m.set(e.source, new Set()).get(e.source)!).add(e.target);
      (m.get(e.target) ?? m.set(e.target, new Set()).get(e.target)!).add(e.source);
    });
    return m;
  }, [net]);

  // (re)build & run the simulation when data changes
  useEffect(() => {
    if (!net || net.nodes.length === 0) return;
    const R = Math.min(W, H) / 2 - 40;
    nodesRef.current = net.nodes.map((n, i) => {
      const a = (i / net.nodes.length) * Math.PI * 2;
      return {
        ...n,
        x: W / 2 + Math.cos(a) * R * 0.6,
        y: H / 2 + Math.sin(a) * R * 0.6,
        vx: 0, vy: 0,
      };
    });

    const idIndex = new Map(nodesRef.current.map((n, i) => [n.id, i]));
    const links = net.edges
      .map((e) => ({ s: idIndex.get(e.source), t: idIndex.get(e.target) }))
      .filter((l) => l.s !== undefined && l.t !== undefined) as
      { s: number; t: number }[];

    let alpha = 1;
    let raf = 0;

    const step = () => {
      const nodes = nodesRef.current;
      // charge repulsion (O(n^2), fine for <=50 nodes)
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          let dx = a.x - b.x, dy = a.y - b.y;
          let d2 = dx * dx + dy * dy || 0.01;
          const f = (2200 * alpha) / d2;
          const d = Math.sqrt(d2);
          const ux = dx / d, uy = dy / d;
          a.vx += ux * f; a.vy += uy * f;
          b.vx -= ux * f; b.vy -= uy * f;
        }
      }
      // link springs
      for (const l of links) {
        const a = nodes[l.s], b = nodes[l.t];
        let dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
        const f = ((d - 90) / d) * 0.06 * alpha;
        const fx = dx * f, fy = dy * f;
        a.vx += fx; a.vy += fy;
        b.vx -= fx; b.vy -= fy;
      }
      // centering + integrate
      for (const n of nodes) {
        n.vx += (W / 2 - n.x) * 0.002 * alpha;
        n.vy += (H / 2 - n.y) * 0.002 * alpha;
        if (n.fx != null) { n.x = n.fx; n.vx = 0; }
        if (n.fy != null) { n.y = n.fy; n.vy = 0; }
        n.vx *= 0.86; n.vy *= 0.86;
        n.x += n.vx; n.y += n.vy;
        n.x = Math.max(24, Math.min(W - 24, n.x));
        n.y = Math.max(24, Math.min(H - 24, n.y));
      }
      alpha *= 0.985;
      setTick((t) => t + 1);
      if (alpha > 0.03 || dragId.current) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [net]);

  function toSvg(e: React.PointerEvent): { x: number; y: number } {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  }

  function onPointerDown(e: React.PointerEvent, id: string) {
    dragId.current = id;
    (e.target as Element).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!dragId.current) return;
    const { x, y } = toSvg(e);
    const n = nodesRef.current.find((k) => k.id === dragId.current);
    if (n) { n.fx = x; n.fy = y; setTick((t) => t + 1); }
  }
  function onPointerUp() {
    const n = nodesRef.current.find((k) => k.id === dragId.current);
    if (n) { n.fx = null; n.fy = null; }
    dragId.current = null;
  }

  const nodes = nodesRef.current;
  const isActive = (id: string) =>
    !hover || hover === id || neighbours.get(hover)?.has(id);

  return (
    <Card className="p-5">
      <div className="mb-1 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">
            Fraud actor network
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            How numbers, links, scam types and regions connect
          </p>
        </div>
        <div className="hidden gap-3 sm:flex">
          {(Object.keys(TYPE_COLOR) as NodeType[]).map((t) => (
            <span key={t} className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: TYPE_COLOR[t] }} />
              {TYPE_LABEL[t]}
            </span>
          ))}
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="mt-3 h-[420px] w-full" />
      ) : !net || net.nodes.length === 0 ? (
        <EmptyState title="No network yet" hint="Connections appear as reports come in." />
      ) : (
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="mt-2 h-auto w-full touch-none select-none"
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          role="img"
          aria-label="Force-directed graph of connected fraud actors"
        >
          {/* edges */}
          {net.edges.map((e, i) => {
            const a = nodes.find((n) => n.id === e.source);
            const b = nodes.find((n) => n.id === e.target);
            if (!a || !b) return null;
            const lit = !hover || (isActive(e.source) && isActive(e.target) &&
              (hover === e.source || hover === e.target ||
               neighbours.get(hover)?.has(e.source) || neighbours.get(hover)?.has(e.target)));
            return (
              <line
                key={i}
                x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                stroke="currentColor"
                className="text-slate-300 dark:text-white/15"
                strokeWidth={1}
                opacity={lit ? 0.9 : 0.15}
              />
            );
          })}
          {/* nodes */}
          {nodes.map((n) => {
            const r = (n.type === "vector" ? 6 : 11) + Math.min(n.weight, 8) * 1.4;
            const active = isActive(n.id);
            return (
              <g
                key={n.id}
                transform={`translate(${n.x},${n.y})`}
                style={{ cursor: "grab", opacity: active ? 1 : 0.25 }}
                onPointerDown={(e) => onPointerDown(e, n.id)}
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover(null)}
              >
                <circle
                  r={r}
                  fill={TYPE_COLOR[n.type]}
                  stroke="var(--color-paper, #fff)"
                  strokeWidth={1.5}
                  className="dark:stroke-ink-2"
                />
                {(n.type !== "vector" || hover === n.id || n.weight >= 3) && (
                  <text
                    y={r + 11}
                    textAnchor="middle"
                    className="fill-slate-600 dark:fill-slate-300"
                    style={{ fontSize: 10, fontWeight: n.type === "vector" ? 400 : 600 }}
                  >
                    {n.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      <p className="mt-1 text-xs text-slate-400">
        Tip: hover to trace connections, drag a node to explore clusters.
      </p>
    </Card>
  );
}
