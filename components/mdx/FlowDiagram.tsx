"use client";

import { useId, useMemo, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { useInView } from "@/components/anim/useInView";
import StepControls from "@/components/anim/StepControls";

export type GraphNode = { id: string; label: string; detail?: string; row?: number; col?: number };
export type GraphEdge = { from: string; to: string; label?: string; animated?: boolean };
export type GraphProps = {
  title: string;
  description: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  direction?: "horizontal" | "vertical";
  height?: number;
};

const NODE_W = 184;
const GAP_X = 70;
const GAP_Y = 62;
const PAD = 18;
const LINE = 15;

/** Greedy word wrap for SVG text, which has no wrapping of its own. */
export function wrapText(text: string, max: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (line && (line + " " + w).length > max) {
      lines.push(line);
      line = w;
    } else line = line ? line + " " + w : w;
  }
  if (line) lines.push(line);
  return lines;
}

type Box = { id: string; x: number; y: number; w: number; h: number; label: string[]; detail: string[] };

/** A curved path from box a to box b, leaving and entering on the facing sides. */
export function edgePath(a: Box, b: Box): { d: string; mid: { x: number; y: number } } {
  const acx = a.x + a.w / 2, acy = a.y + a.h / 2;
  const bcx = b.x + b.w / 2, bcy = b.y + b.h / 2;
  const dx = bcx - acx, dy = bcy - acy;
  let sx, sy, ex, ey, c1x, c1y, c2x, c2y;
  if (Math.abs(dx) >= Math.abs(dy) * 1.1) {
    const dir = Math.sign(dx);
    sx = dir > 0 ? a.x + a.w : a.x;
    ex = dir > 0 ? b.x : b.x + b.w;
    sy = acy;
    ey = bcy;
    const k = Math.max(30, Math.abs(ex - sx) / 2);
    c1x = sx + dir * k; c1y = sy;
    c2x = ex - dir * k; c2y = ey;
  } else {
    const dir = Math.sign(dy) || 1;
    sy = dir > 0 ? a.y + a.h : a.y;
    ey = dir > 0 ? b.y : b.y + b.h;
    sx = acx;
    ex = bcx;
    const k = Math.max(24, Math.abs(ey - sy) / 2);
    c1x = sx; c1y = sy + dir * k;
    c2x = ex; c2y = ey - dir * k;
  }
  // Point at t = 0.5 on the cubic Bézier, for the edge label.
  const mid = {
    x: 0.125 * sx + 0.375 * c1x + 0.375 * c2x + 0.125 * ex,
    y: 0.125 * sy + 0.375 * c1y + 0.375 * c2y + 0.125 * ey,
  };
  return { d: `M${sx},${sy} C${c1x},${c1y} ${c2x},${c2y} ${ex},${ey}`, mid };
}

/**
 * An animated node-and-arrow diagram drawn in SVG with GSAP.
 * When it scrolls into view the boxes pop in one by one, the arrows draw
 * themselves, and small pulses then travel along each arrow to show the flow.
 * Readers can step through the nodes in order, or hover/focus any node to
 * light up what it connects to and read its detail.
 */
export default function FlowDiagram({ title, nodes, edges, direction = "horizontal", height = 260 }: GraphProps) {
  const uid = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root);
  const [step, setStep] = useState(-1);
  const [hover, setHover] = useState<string | null>(null);
  const [replay, setReplay] = useState(0);

  const { boxes, width, heightPx, paths } = useMemo(() => {
    const labelled = nodes.map((n) => ({
      n,
      label: wrapText(n.label, 22),
      detail: n.detail ? wrapText(n.detail, 26) : [],
    }));
    const h = Math.max(...labelled.map((l) => 22 + l.label.length * 17 + l.detail.length * LINE));
    const boxes: Box[] = labelled.map(({ n, label, detail }, i) => {
      const col = n.col ?? (direction === "horizontal" ? i : 0);
      const row = n.row ?? (direction === "horizontal" ? 0 : i);
      return { id: n.id, x: PAD + col * (NODE_W + GAP_X), y: PAD + row * (h + GAP_Y), w: NODE_W, h, label, detail };
    });
    const width = Math.max(...boxes.map((b) => b.x + b.w)) + PAD;
    const heightPx = Math.max(...boxes.map((b) => b.y + b.h)) + PAD;
    const byId = new Map(boxes.map((b) => [b.id, b]));
    const paths = edges
      .map((e, i) => {
        const a = byId.get(e.from), b = byId.get(e.to);
        if (!a || !b || a === b) return null;
        return { i, e, ...edgePath(a, b) };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);
    return { boxes, width, heightPx, paths };
  }, [nodes, edges, direction]);

  // Which node is "lit": the hovered one wins, otherwise the current step.
  const activeId = hover ?? (step >= 0 ? nodes[step]?.id : null);
  const visited = new Set(step >= 0 ? nodes.slice(0, step + 1).map((n) => n.id) : []);
  const edgeLit = (e: GraphEdge) =>
    activeId ? e.from === activeId || e.to === activeId : step >= 0 ? visited.has(e.from) && visited.has(e.to) : false;
  const nodeDim = (id: string) => {
    if (!activeId) return false;
    if (id === activeId) return false;
    return !edges.some((e) => (e.from === activeId && e.to === id) || (e.to === activeId && e.from === id));
  };

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) {
        gsap.set(q(".fd-node, .fd-edge, .fd-elabel"), { clearProps: "all" });
        gsap.set(q(".fd-dot"), { autoAlpha: 0 });
        return;
      }
      if (!inView) {
        gsap.set(q(".fd-node, .fd-elabel"), { autoAlpha: 0 });
        gsap.set(q(".fd-edge"), { drawSVG: "0%" });
        gsap.set(q(".fd-dot"), { autoAlpha: 0 });
        return;
      }
      gsap.set(q(".fd-dot"), { autoAlpha: 0 });
      const tl = gsap.timeline();
      tl.fromTo(
        q(".fd-node"),
        { autoAlpha: 0, y: 14, scale: 0.9, transformOrigin: "50% 50%" },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.7)", stagger: 0.12 }
      )
        .fromTo(q(".fd-edge"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.6, ease: "power2.inOut", stagger: 0.1 }, "-=0.35")
        .fromTo(q(".fd-elabel"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.05 }, "-=0.3");
      // Pulses that keep travelling along each arrow once it is drawn.
      q(".fd-dot").forEach((dot, i) => {
        const path = q(`#${uid}-p${dot.getAttribute("data-edge")}`)[0] as unknown as SVGPathElement | undefined;
        if (!path) return;
        tl.set(dot, { autoAlpha: 1 }, ">-0.1");
        gsap.to(dot, {
          motionPath: { path, align: path, alignOrigin: [0.5, 0.5] },
          duration: 1.9,
          ease: "none",
          repeat: -1,
          delay: tl.duration() + i * 0.25,
        });
      });
    },
    { scope: root, dependencies: [inView, replay, paths.length], revertOnUpdate: true }
  );

  const describe = (id: string) => {
    const n = nodes.find((x) => x.id === id);
    if (!n) return null;
    const from = edges.filter((e) => e.to === id).map((e) => `${nodes.find((x) => x.id === e.from)?.label}${e.label ? ` (${e.label})` : ""}`);
    const to = edges.filter((e) => e.from === id).map((e) => `${nodes.find((x) => x.id === e.to)?.label}${e.label ? ` (${e.label})` : ""}`);
    return { n, from, to };
  };
  const info = activeId ? describe(activeId) : null;

  return (
    <div ref={root} className="flex h-full flex-col">
      <svg
        viewBox={`0 0 ${width} ${heightPx}`}
        className="mx-auto block h-auto w-full"
        style={{ maxHeight: height }}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <marker id={`${uid}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
          </marker>
          <marker id={`${uid}-arrow-dim`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--card-border)" />
          </marker>
        </defs>

        {paths.map(({ i, e, d }) => {
          const lit = edgeLit(e);
          const quiet = activeId !== null && !lit;
          return (
            <path
              key={`p${i}`}
              id={`${uid}-p${i}`}
              className="fd-edge"
              d={d}
              fill="none"
              stroke={quiet ? "var(--card-border)" : "var(--accent)"}
              strokeWidth={lit ? 2.6 : 1.6}
              strokeLinecap="round"
              markerEnd={`url(#${uid}-${quiet ? "arrow-dim" : "arrow"})`}
              style={{ transition: "stroke 200ms, stroke-width 200ms" }}
            />
          );
        })}

        {paths.map(({ i, e }) =>
          e.animated === false ? null : (
            <circle key={`d${i}`} className="fd-dot" data-edge={i} r={3.6} fill="var(--highlight)" stroke="var(--ink)" strokeWidth={0.8} />
          )
        )}

        {paths.map(({ i, e, mid }) =>
          e.label ? (
            <g key={`l${i}`} className="fd-elabel" pointerEvents="none">
              <rect
                x={mid.x - (e.label.length * 6.4) / 2 - 6}
                y={mid.y - 10}
                width={e.label.length * 6.4 + 12}
                height={20}
                rx={10}
                fill="var(--card)"
                stroke="var(--card-border)"
              />
              <text x={mid.x} y={mid.y + 4} textAnchor="middle" fontSize={11.5} fill="var(--body)">
                {e.label}
              </text>
            </g>
          ) : null
        )}

        {boxes.map((b, i) => {
          const isActive = b.id === activeId;
          const dim = nodeDim(b.id);
          const done = step >= 0 && visited.has(b.id) && !isActive;
          return (
            <g
              key={b.id}
              className="fd-node"
              style={{ opacity: dim ? 0.38 : 1, transition: "opacity 200ms", cursor: "pointer" }}
              onPointerEnter={() => setHover(b.id)}
              onPointerLeave={() => setHover(null)}
              onClick={() => setStep(i)}
            >
              <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={14}
                fill={isActive ? "var(--accent-bg)" : "var(--card)"}
                stroke={isActive || done ? "var(--accent)" : "var(--card-border)"}
                strokeWidth={isActive ? 2.4 : 1.4}
                style={{ transition: "fill 200ms, stroke 200ms" }}
              />
              <rect x={b.x} y={b.y + 12} width={4} height={b.h - 24} rx={2} fill={isActive || done ? "var(--accent)" : "var(--highlight)"} />
              <text x={b.x + b.w / 2} y={b.y + 26} textAnchor="middle" fontSize={13.5} fontWeight={650} fill="var(--heading)">
                {b.label.map((l, k) => (
                  <tspan key={k} x={b.x + b.w / 2} dy={k === 0 ? 0 : 17}>
                    {l}
                  </tspan>
                ))}
              </text>
              {b.detail.length > 0 && (
                <text x={b.x + b.w / 2} y={b.y + 26 + b.label.length * 17} textAnchor="middle" fontSize={11.5} fill="var(--secondary)">
                  {b.detail.map((l, k) => (
                    <tspan key={k} x={b.x + b.w / 2} dy={k === 0 ? 0 : LINE}>
                      {l}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div className="mt-auto space-y-2 border-t border-card-border bg-muted/60 px-3 py-2.5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Nodes of ${title}`}>
          {nodes.map((n, i) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setStep(i)}
              onFocus={() => setHover(n.id)}
              onBlur={() => setHover(null)}
              aria-pressed={step === i}
              className={`min-h-8 rounded-full border px-2.5 text-xs font-medium transition-colors ${
                step === i ? "border-accent bg-accent text-white" : "border-card-border bg-card text-body hover:border-accent"
              }`}
            >
              {n.label}
            </button>
          ))}
        </div>
        <p className="min-h-5 text-sm text-body" aria-live="polite">
          {info ? (
            <>
              <strong className="text-heading">{info.n.label}</strong>
              {info.n.detail ? ` · ${info.n.detail}` : ""}
              {info.from.length > 0 && <span className="text-secondary"> · from {info.from.join(", ")}</span>}
              {info.to.length > 0 && <span className="text-secondary"> · to {info.to.join(", ")}</span>}
            </>
          ) : (
            <span className="text-secondary">Hover or tap a box, or step through the diagram in order.</span>
          )}
        </p>
        <StepControls
          step={step}
          total={nodes.length}
          onStep={setStep}
          onReplay={() => {
            setStep(-1);
            setReplay((r) => r + 1);
          }}
        />
      </div>
    </div>
  );
}
