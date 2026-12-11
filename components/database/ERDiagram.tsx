"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { useInView } from "@/components/anim/useInView";
import StepControls from "@/components/anim/StepControls";
import {
  ER_KIND_INFO,
  ER_SIZES,
  descendants,
  isAttribute,
  resolveStep,
  type ERDiagramData,
  type ERKind,
  type ERNode,
} from "@/lib/database/er";
import { ER_DIAGRAMS, type ERDiagramName } from "@/lib/database/erDiagrams";

type Pt = { x: number; y: number };

const LEGEND: ERKind[] = ["entity", "weak", "rel", "idrel", "attr", "key", "partial", "multi", "derived"];

export function LegendIcon({ kind }: { kind: ERKind }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.4 };
  switch (kind) {
    case "entity":
      return <rect x="3" y="7" width="26" height="14" rx="1" {...s} />;
    case "weak":
      return (
        <>
          <rect x="3" y="7" width="26" height="14" rx="1" {...s} />
          <rect x="6" y="10" width="20" height="8" {...s} />
        </>
      );
    case "rel":
      return <path d="M16 4 30 14 16 24 2 14z" {...s} />;
    case "idrel":
      return (
        <>
          <path d="M16 4 30 14 16 24 2 14z" {...s} />
          <path d="M16 8.5 24 14 16 19.5 8 14z" {...s} />
        </>
      );
    case "multi":
      return (
        <>
          <ellipse cx="16" cy="14" rx="13" ry="8" {...s} />
          <ellipse cx="16" cy="14" rx="9.5" ry="5" {...s} />
        </>
      );
    case "derived":
      return <ellipse cx="16" cy="14" rx="13" ry="8" {...s} strokeDasharray="3 2" />;
    default:
      return (
        <>
          <ellipse cx="16" cy="14" rx="13" ry="8" {...s} />
          {kind !== "attr" && <line x1="9" y1="17" x2="23" y2="17" {...s} strokeDasharray={kind === "partial" ? "2.5 2" : undefined} />}
        </>
      );
  }
}

/**
 * An interactive Chen-notation ER diagram.
 * It builds up step by step (GSAP pops shapes in and draws the lines), any
 * shape can be dragged to tidy the layout, clicking a shape explains its
 * notation, and the legend lights up every shape of one kind.
 */
export default function ERDiagram({ name, data: given, startComplete = false }: { name?: ERDiagramName; data?: ERDiagramData; startComplete?: boolean }) {
  const data = given ?? ER_DIAGRAMS[name ?? "company"];
  const root = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const inView = useInView(root, 0.15);
  const last = data.steps.length - 1;
  const [step, setStep] = useState(startComplete ? last : 0);
  const [animKey, setAnimKey] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [kindFocus, setKindFocus] = useState<ERKind | null>(null);
  const [moved, setMoved] = useState<Record<string, Pt>>({});
  const drag = useRef<{ ids: string[]; start: Pt; origin: Record<string, Pt>; moved: boolean } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);

  const byId = useMemo(() => new Map(data.nodes.map((n) => [n.id, n])), [data]);
  const stepOf = useMemo(() => new Map(data.nodes.map((n) => [n.id, resolveStep(n, byId)])), [data, byId]);
  const pos = (id: string): Pt => moved[id] ?? byId.get(id)!;

  const goTo = (s: number) => {
    setStep(s);
    setAnimKey((k) => k + 1);
  };

  // A wide diagram scrolls sideways: bring the shapes this step reveals into view.
  useEffect(() => {
    const sc = scroller.current;
    if (!sc || sc.scrollWidth <= sc.clientWidth || animKey === 0) return;
    const shapes = [...sc.querySelectorAll<SVGGElement>(`.er-shape[data-step="${step}"]`)];
    if (!shapes.length) return;
    const base = sc.getBoundingClientRect();
    const xs = shapes.map((g) => g.getBoundingClientRect()).flatMap((r) => [r.left, r.right]);
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2 - base.left + sc.scrollLeft;
    sc.scrollTo({ left: Math.max(0, mid - sc.clientWidth / 2), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [step, animKey]);

  // Full-screen view: Escape closes it, and the page behind does not scroll.
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  // Animate whatever the current step just revealed.
  useGSAP(
    () => {
      if (!inView || prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      const sel = animKey === 0 && startComplete ? "[data-step]" : `[data-step="${step}"]`;
      const shapes = q(`.er-shape${sel}`);
      const lines = q(`.er-line${sel} line, .er-line${sel} path`);
      const tl = gsap.timeline();
      tl.fromTo(lines, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.45, ease: "power1.inOut", stagger: 0.03 }).fromTo(
        shapes,
        { autoAlpha: 0, scale: 0.6, transformOrigin: "50% 50%" },
        { autoAlpha: 1, scale: 1, duration: 0.45, ease: "back.out(1.8)", stagger: 0.04 },
        0
      );
    },
    { scope: root, dependencies: [inView, animKey], revertOnUpdate: true }
  );

  // Legend focus: a quick pulse on every shape of that kind.
  useGSAP(
    () => {
      if (!kindFocus || prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(`.er-shape[data-kind="${kindFocus}"]`), { scale: 1 }, { scale: 1.12, yoyo: true, repeat: 1, duration: 0.25, transformOrigin: "50% 50%" });
    },
    { scope: root, dependencies: [kindFocus] }
  );

  const toSvg = (e: ReactPointerEvent): Pt => {
    const svg = svgRef.current!;
    const m = svg.getScreenCTM();
    if (!m) return { x: e.clientX, y: e.clientY };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const onDown = (e: ReactPointerEvent, id: string) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const ids = [id, ...descendants(id, data.nodes)];
    drag.current = { ids, start: toSvg(e), origin: Object.fromEntries(ids.map((i) => [i, pos(i)])), moved: false };
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toSvg(e);
    const dx = p.x - d.start.x, dy = p.y - d.start.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    setMoved((m) => {
      const next = { ...m };
      for (const i of d.ids) next[i] = { x: d.origin[i].x + dx, y: d.origin[i].y + dy };
      return next;
    });
  };
  const onUp = (id: string) => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved) setSelected((s) => (s === id ? null : id));
  };

  const visible = (s: number) => s <= step;
  const sel = selected ? byId.get(selected) : null;
  const related = new Set<string>();
  if (selected) {
    related.add(selected);
    for (const l of data.links) {
      if (l.rel === selected || l.ent === selected) {
        related.add(l.rel);
        related.add(l.ent);
      }
    }
    const n = byId.get(selected);
    if (n?.parent) related.add(n.parent);
    for (const n2 of data.nodes) if (n2.parent === selected) related.add(n2.id);
  }
  const dimmed = (id: string) => (selected ? !related.has(id) : kindFocus ? byId.get(id)?.kind !== kindFocus : false);

  const linkInfo = sel
    ? data.links
        .filter((l) => l.rel === sel.id || l.ent === sel.id)
        .map((l) => {
          const other = byId.get(l.rel === sel.id ? l.ent : l.rel)!;
          return `${other.label}${l.card ? ` (${l.card}${l.total ? ", total" : ", partial"})` : ""}${l.role ? ` as ${l.role}` : ""}`;
        })
    : [];

  return (
    <figure className="not-prose my-6 space-y-2" role="group" aria-label={`${data.title}. ${data.description}`}>
      <div
        ref={root}
        className={
          expanded
            ? "fixed inset-0 z-50 flex flex-col overflow-hidden bg-card"
            : "overflow-hidden rounded-[var(--radius-md)] border border-card-border bg-card"
        }
        role={expanded ? "dialog" : undefined}
        aria-modal={expanded || undefined}
        aria-label={expanded ? `${data.title}, full screen` : undefined}
      >
        <div className="flex flex-wrap gap-1.5 border-b border-card-border bg-muted/60 px-3 py-2" role="group" aria-label="Chen notation legend">
          {LEGEND.filter((k) => data.nodes.some((n) => n.kind === k)).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kindFocus === k}
              onClick={() => {
                setSelected(null);
                const turningOn = kindFocus !== k;
                setKindFocus(turningOn ? k : null);
                // Shapes of this kind may not be built yet: show the whole diagram so the highlight is visible.
                if (turningOn && !data.nodes.some((n) => n.kind === k && (stepOf.get(n.id) ?? 0) <= step)) goTo(last);
              }}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2 text-xs font-medium transition-colors ${
                kindFocus === k ? "border-accent bg-accent-bg text-accent" : "border-card-border bg-card text-body hover:border-accent"
              }`}
            >
              <svg width="32" height="28" viewBox="0 0 32 28" aria-hidden="true" className="h-5 w-6">
                <LegendIcon kind={k} />
              </svg>
              {ER_KIND_INFO[k].name}
            </button>
          ))}
        </div>

        <div ref={scroller} className={expanded ? "min-h-0 flex-1 overflow-auto" : "overflow-x-auto"}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${data.width} ${data.height}`}
            className="block h-auto w-full touch-none select-none"
            style={expanded ? { minWidth: Math.min(data.width, 1100), maxHeight: "100%" } : { minWidth: Math.min(data.width, 760) }}
            aria-hidden="true"
            focusable="false"
            onPointerMove={onMove}
          >
            {/* Attribute lines */}
            {data.nodes
              .filter((n) => n.parent)
              .map((n) => {
                const a = pos(n.id), b = pos(n.parent!);
                const s = stepOf.get(n.id)!;
                return (
                  <g key={`al-${n.id}`} className="er-line" data-step={s} style={{ display: visible(s) ? undefined : "none", opacity: dimmed(n.id) ? 0.2 : 1 }}>
                    <line x1={b.x} y1={b.y} x2={a.x} y2={a.y} stroke="var(--secondary)" strokeWidth={1.2} />
                  </g>
                );
              })}

            {/* Relationship lines, with cardinality and roles */}
            {data.links.map((l, i) => {
              const r = pos(l.rel), eRaw = pos(l.ent);
              const e = { x: eRaw.x + (l.dx ?? 0), y: eRaw.y + (l.dy ?? 0) };
              const s = l.step ?? stepOf.get(l.rel) ?? 0;
              const len = Math.hypot(e.x - r.x, e.y - r.y) || 1;
              const nx = -(e.y - r.y) / len, ny = (e.x - r.x) / len;
              const off = l.total ? 2.6 : 0;
              const lit = selected ? related.has(l.rel) && related.has(l.ent) : false;
              const stroke = lit ? "var(--accent)" : "var(--heading)";
              const t = Math.min(0.42, 70 / len);
              const cx = r.x + (e.x - r.x) * (1 - t) + nx * 11, cy = r.y + (e.y - r.y) * (1 - t) + ny * 11;
              const side = 13 * (l.roleSide ?? 1);
              const rx = r.x + (e.x - r.x) * 0.5 - nx * side, ry = r.y + (e.y - r.y) * 0.5 - ny * side;
              return (
                <g
                  key={`l-${i}`}
                  className="er-line"
                  data-step={s}
                  style={{ display: visible(s) ? undefined : "none", opacity: dimmed(l.rel) && dimmed(l.ent) ? 0.2 : 1 }}
                >
                  {l.total ? (
                    <>
                      <line x1={r.x + nx * off} y1={r.y + ny * off} x2={e.x + nx * off} y2={e.y + ny * off} stroke={stroke} strokeWidth={1.4} />
                      <line x1={r.x - nx * off} y1={r.y - ny * off} x2={e.x - nx * off} y2={e.y - ny * off} stroke={stroke} strokeWidth={1.4} />
                    </>
                  ) : (
                    <line x1={r.x} y1={r.y} x2={e.x} y2={e.y} stroke={stroke} strokeWidth={1.4} />
                  )}
                  {l.card && (
                    <text x={cx} y={cy + 4} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--accent)">
                      {l.card}
                    </text>
                  )}
                  {l.role && (
                    <text x={rx} y={ry + 4} textAnchor="middle" fontSize={11} fontStyle="italic" fill="var(--secondary)">
                      {l.role}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Shapes */}
            {data.nodes.map((n) => {
              const p = pos(n.id);
              const s = stepOf.get(n.id)!;
              const isSel = selected === n.id;
              const stroke = isSel ? "var(--accent)" : "var(--heading)";
              const sw = isSel ? 2.4 : 1.4;
              return (
                <g
                  key={n.id}
                  className="er-shape"
                  data-step={s}
                  data-kind={n.kind}
                  style={{ display: visible(s) ? undefined : "none", cursor: "grab" }}
                  onPointerDown={(e) => onDown(e, n.id)}
                  onPointerUp={() => onUp(n.id)}
                >
                  {/* Dimming sits on an inner group: GSAP animates the outer one's opacity when it is built. */}
                  <g style={{ opacity: dimmed(n.id) ? 0.25 : 1, transition: "opacity 200ms" }}>
                    <ERShape node={n} at={p} stroke={stroke} strokeWidth={sw} />
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="space-y-2 border-t border-card-border bg-muted/60 px-3 py-2.5">
          <div className="min-h-10 text-sm text-body" aria-live="polite">
            {sel ? (
              <p>
                <strong className="text-heading">{sel.label}</strong>{" "}
                <span className="rounded-full bg-accent-bg px-2 py-0.5 text-xs font-medium text-accent">{ER_KIND_INFO[sel.kind].name}</span>{" "}
                {sel.note ?? ER_KIND_INFO[sel.kind].meaning}
                {sel.parent && <span className="text-secondary"> · belongs to {byId.get(sel.parent)?.label}</span>}
                {linkInfo.length > 0 && <span className="text-secondary"> · connects to {linkInfo.join("; ")}</span>}
              </p>
            ) : kindFocus ? (
              <p>
                <strong className="text-heading">{ER_KIND_INFO[kindFocus].name}.</strong> {ER_KIND_INFO[kindFocus].meaning}
              </p>
            ) : (
              <p>
                <strong className="text-heading">{data.steps[step].title}.</strong> {data.steps[step].text}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1">
              <StepControls step={step} total={data.steps.length} onStep={goTo} onReplay={() => goTo(0)} label="Build step" />
            </div>
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              aria-pressed={expanded}
              className="inline-flex min-h-9 items-center rounded-[var(--radius-sm)] border border-accent bg-card px-3 text-sm font-medium text-accent transition-colors hover:bg-accent-bg"
            >
              {expanded ? "✕ Close full screen" : "⤢ Full screen"}
            </button>
            <button
              type="button"
              onClick={() => goTo(last)}
              disabled={step === last}
              className="inline-flex min-h-9 items-center rounded-[var(--radius-sm)] border border-card-border bg-card px-3 text-sm font-medium text-heading transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
            >
              Show all
            </button>
            {Object.keys(moved).length > 0 && (
              <button
                type="button"
                onClick={() => setMoved({})}
                className="inline-flex min-h-9 items-center rounded-[var(--radius-sm)] border border-card-border bg-card px-3 text-sm font-medium text-secondary transition-colors hover:border-accent hover:text-accent"
              >
                Reset layout
              </button>
            )}
          </div>
          <p className="text-xs text-secondary">
            Click a shape to see what it means, or a legend entry to find every shape of that kind. Drag shapes to rearrange the diagram.
            {!expanded && " Open full screen to read a large diagram at full size."}
          </p>
        </div>
      </div>
      <figcaption className="text-sm text-secondary">
        {data.title}
        <span className="sr-only"> {data.description}</span>
      </figcaption>
    </figure>
  );
}

export function ERShape({ node, at, stroke, strokeWidth }: { node: ERNode; at: Pt; stroke: string; strokeWidth: number }) {
  const { x, y } = at;
  const fill = "var(--card)";
  if (node.kind === "entity" || node.kind === "weak") {
    const { w, h } = ER_SIZES.entity(node.label);
    return (
      <>
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill="var(--tint-database-bg, var(--accent-bg))" stroke={stroke} strokeWidth={strokeWidth} />
        {node.kind === "weak" && <rect x={x - w / 2 + 4} y={y - h / 2 + 4} width={w - 8} height={h - 8} fill="none" stroke={stroke} strokeWidth={strokeWidth} />}
        <text x={x} y={y + 5} textAnchor="middle" fontSize={13.5} fontWeight={700} fill="var(--heading)" letterSpacing="0.02em">
          {node.label}
        </text>
      </>
    );
  }
  if (node.kind === "rel" || node.kind === "idrel") {
    const { w, h } = ER_SIZES.rel(node.label);
    const d = (k: number) => `M${x},${y - h / 2 + k} L${x + w / 2 - k * 1.6},${y} L${x},${y + h / 2 - k} L${x - w / 2 + k * 1.6},${y} Z`;
    return (
      <>
        <path d={d(0)} fill="var(--highlight-bg, var(--card))" stroke={stroke} strokeWidth={strokeWidth} />
        {node.kind === "idrel" && <path d={d(6)} fill="none" stroke={stroke} strokeWidth={strokeWidth} />}
        <text x={x} y={y + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--heading)">
          {node.label}
        </text>
      </>
    );
  }
  if (isAttribute(node.kind)) {
    const { rx, ry } = ER_SIZES.attr(node.label);
    const tw = node.label.length * 6.6;
    return (
      <>
        <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={node.kind === "derived" ? "5 3" : undefined} />
        {node.kind === "multi" && <ellipse cx={x} cy={y} rx={rx - 4} ry={ry - 4} fill="none" stroke={stroke} strokeWidth={strokeWidth} />}
        <text x={x} y={y + 4} textAnchor="middle" fontSize={11.5} fill="var(--heading)">
          {node.label}
        </text>
        {(node.kind === "key" || node.kind === "partial") && (
          <line
            x1={x - tw / 2}
            y1={y + 7}
            x2={x + tw / 2}
            y2={y + 7}
            stroke="var(--heading)"
            strokeWidth={1.1}
            strokeDasharray={node.kind === "partial" ? "3 2" : undefined}
          />
        )}
      </>
    );
  }
  return null;
}
