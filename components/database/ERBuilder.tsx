"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { ERShape, LegendIcon } from "./ERDiagram";
import { ER_KIND_INFO, ER_SIZES, isAttribute, type ERDiagramData, type ERKind, type ERNode } from "@/lib/database/er";
import {
  EMPTY_BUILD,
  KIND_CHOICES,
  activePhases,
  categoryOf,
  connect,
  evaluate,
  phaseNodes,
  removeNode,
  solveNode,
  type BuildState,
  type Conn,
  type PhaseId,
  type Verdict,
} from "@/lib/database/erBuilder";

type Pt = { x: number; y: number };

/** Half-size of a shape, for underlays, hit areas and placing the connect handle. */
function half(kind: ERKind | null, label: string): { w: number; h: number } {
  if (!kind || kind === "entity" || kind === "weak") {
    const s = ER_SIZES.entity(label);
    return { w: s.w / 2, h: s.h / 2 };
  }
  if (kind === "rel" || kind === "idrel") {
    const s = ER_SIZES.rel(label);
    return { w: s.w / 2, h: s.h / 2 };
  }
  const s = ER_SIZES.attr(label);
  return { w: s.rx, h: s.ry };
}

/**
 * Build an assignment's ER diagram yourself, guided phase by phase. Drag parts from the tray onto
 * the canvas (or tap a part to drop it in view), choose each one's Chen shape, connect shapes by
 * dragging from the ⊕ handle (or with "Connect to"), and set each relationship line's cardinality
 * and participation. "Check" marks every part against the model answer and explains what is wrong;
 * "Hint" points at the next problem and "Show me" fixes the selected part.
 */
export default function ERBuilder({
  model,
  storageKey,
  requirements,
  onProgress,
}: {
  model: ERDiagramData;
  storageKey: string;
  requirements?: string[];
  onProgress?: (correct: number, total: number, verdicts: Map<string, Verdict>) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const byId = useMemo(() => new Map(model.nodes.map((n) => [n.id, n])), [model]);
  const phases = useMemo(() => activePhases(model), [model]);

  const [state, setStateRaw] = useState<BuildState>(EMPTY_BUILD);
  const [loaded, setLoaded] = useState(false);
  const [phase, setPhase] = useState<PhaseId>(phases[0].id);
  const [selected, setSelected] = useState<{ type: "node" | "conn"; id: string } | null>(null);
  const [marks, setMarks] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "info" | "good" | "bad" } | null>(null);
  // Big diagrams are unreadable when squeezed to the column, so they open zoomed in.
  const [zoom, setZoom] = useState<"fit" | "large">(model.width > 1000 ? "large" : "fit");
  const [expanded, setExpanded] = useState(false);
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null);
  const [wire, setWire] = useState<{ from: string; to: Pt } | null>(null);
  const drag = useRef<{ id: string; start: Pt; origin: Pt; moved: boolean } | null>(null);
  const trayDrag = useRef<{ id: string; sx: number; sy: number; moved: boolean } | null>(null);
  const seq = useRef(0);

  // Saved work is read after hydration: localStorage exists only in the browser.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null") as BuildState | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved?.placed) setStateRaw(saved);
    } catch {
      /* start fresh */
    }
    setLoaded(true);
  }, [storageKey]);

  const verdicts = useMemo(() => evaluate(model, state), [model, state]);
  const correct = [...verdicts.values()].filter((v) => v.ok).length;
  const total = model.nodes.length;
  const phaseItems = phaseNodes(model, phase);
  const phaseOk = phaseItems.filter((n) => verdicts.get(n.id)?.ok).length;

  const setState = (next: BuildState) => {
    setStateRaw(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* storage unavailable: work lasts for this visit */
    }
  };

  useEffect(() => {
    if (loaded) onProgress?.(correct, total, verdicts);
    // onProgress is a callback from the parent; reporting on count changes is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [correct, total, loaded]);

  // Escape closes full screen; the page behind does not scroll meanwhile.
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

  const { contextSafe } = useGSAP({ scope: root });
  const pop = contextSafe((id: string) => {
    if (prefersReducedMotion()) return;
    requestAnimationFrame(() =>
      gsap.fromTo(`[data-node="${id}"]`, { scale: 0.6, autoAlpha: 0, transformOrigin: "50% 50%" }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: "back.out(2)" })
    );
  });
  const shake = contextSafe((id: string) => {
    if (prefersReducedMotion()) return;
    gsap.fromTo(`[data-node="${id}"]`, { x: -4 }, { x: 4, repeat: 5, yoyo: true, duration: 0.05, clearProps: "x" });
  });

  const toSvg = (clientX: number, clientY: number): Pt => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return { x: model.width / 2, y: model.height / 2 };
    const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: Math.max(40, Math.min(model.width - 40, p.x)), y: Math.max(30, Math.min(model.height - 30, p.y)) };
  };

  /** A free spot in the part of the canvas in view, so tapped parts don't land on top of each other. */
  const visibleCentre = (): Pt => {
    const sc = scroller.current?.getBoundingClientRect();
    if (!sc) return { x: model.width / 2, y: model.height / 2 };
    const a = toSvg(sc.left + 20, Math.max(sc.top, 0) + 20);
    const b = toSvg(sc.right - 20, Math.min(sc.bottom, window.innerHeight) - 20);
    const centre = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const taken = Object.values(state.placed);
    const free = (p: Pt) => taken.every((q) => Math.abs(q.x - p.x) > 170 || Math.abs(q.y - p.y) > 70);
    const spots: Pt[] = [];
    for (let y = a.y + 40; y <= b.y - 30; y += 80) for (let x = a.x + 90; x <= b.x - 90; x += 190) spots.push({ x, y });
    spots.sort((p, q) => Math.hypot(p.x - centre.x, p.y - centre.y) - Math.hypot(q.x - centre.x, q.y - centre.y));
    const k = seq.current++ % 5;
    return spots.find(free) ?? { x: centre.x + k * 30, y: centre.y + k * 30 };
  };

  const place = (id: string, at: Pt) => {
    const n = byId.get(id)!;
    const cat = categoryOf(n.kind);
    // Only one choice in the category? Nothing to decide, so set it.
    const only = KIND_CHOICES[cat].length === 1 ? KIND_CHOICES[cat][0] : null;
    setState({ ...state, placed: { ...state.placed, [id]: { kind: only, x: at.x, y: at.y } } });
    setSelected({ type: "node", id });
    setMessage({ text: `${n.label} is on the canvas. Now choose what kind of shape it is.`, tone: "info" });
    pop(id);
  };

  /* ---------- tray: drag a part onto the canvas, or tap it ---------- */
  const onTrayDown = (e: ReactPointerEvent, id: string) => {
    if (e.button !== 0) return;
    trayDrag.current = { id, sx: e.clientX, sy: e.clientY, moved: false };
    const move = (ev: PointerEvent) => {
      const t = trayDrag.current;
      if (!t) return;
      if (!t.moved && Math.hypot(ev.clientX - t.sx, ev.clientY - t.sy) < 6) return;
      t.moved = true;
      setGhost({ id: t.id, x: ev.clientX, y: ev.clientY });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      const t = trayDrag.current;
      trayDrag.current = null;
      setGhost(null);
      if (!t) return;
      if (!t.moved) {
        place(t.id, visibleCentre());
        return;
      }
      const r = scroller.current?.getBoundingClientRect();
      if (r && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) place(t.id, toSvg(ev.clientX, ev.clientY));
      else setMessage({ text: "Drop it on the canvas.", tone: "info" });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /* ---------- canvas: move shapes, select, connect ---------- */
  const capture = (e: ReactPointerEvent) => {
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      /* the pointer has already gone (e.g. a very quick tap) */
    }
  };
  const onShapeDown = (e: ReactPointerEvent, id: string) => {
    e.stopPropagation();
    capture(e);
    const p = state.placed[id];
    drag.current = { id, start: toSvg(e.clientX, e.clientY), origin: { x: p.x, y: p.y }, moved: false };
  };
  const onCanvasMove = (e: ReactPointerEvent) => {
    if (wire) {
      setWire({ ...wire, to: toSvg(e.clientX, e.clientY) });
      return;
    }
    const d = drag.current;
    if (!d) return;
    const p = toSvg(e.clientX, e.clientY);
    const dx = p.x - d.start.x,
      dy = p.y - d.start.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    setStateRaw((s) => ({ ...s, placed: { ...s.placed, [d.id]: { ...s.placed[d.id], x: d.origin.x + dx, y: d.origin.y + dy } } }));
  };
  const onShapeUp = (id: string) => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) setState(state);
    else setSelected({ type: "node", id });
  };

  const doConnect = (a: string, b: string) => {
    const r = connect(state, a, b, `c${Date.now()}`);
    if (r.error) {
      setMessage({ text: r.error, tone: "bad" });
      shake(b);
      return;
    }
    setState(r.state);
    const conn = r.conn!;
    const isRel = !isAttribute(state.placed[conn.from]?.kind ?? "attr");
    setSelected(isRel ? { type: "conn", id: conn.id } : { type: "node", id: a });
    setMessage({
      text: isRel ? `Connected. Now set this line's cardinality and participation.` : `${byId.get(conn.from)?.label} now hangs from ${byId.get(conn.to)?.label}.`,
      tone: "info",
    });
  };

  const onHandleDown = (e: ReactPointerEvent, id: string) => {
    e.stopPropagation();
    capture(e);
    setWire({ from: id, to: toSvg(e.clientX, e.clientY) });
  };
  const onCanvasUp = (e: ReactPointerEvent) => {
    if (!wire) return;
    const from = wire.from;
    setWire(null);
    // The pointer is captured by the handle, so look up what is under it by position.
    const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.closest("[data-node]"))?.closest("[data-node]");
    const to = hit?.getAttribute("data-node");
    if (!to || to === from) {
      setMessage({ text: "Release the line on another shape to connect them.", tone: "info" });
      return;
    }
    doConnect(from, to);
  };

  /* ---------- help ---------- */
  const firstProblem = () => {
    for (const p of phases) {
      for (const n of phaseNodes(model, p.id)) {
        const v = verdicts.get(n.id)!;
        if (!v.ok) return { n, v, p };
      }
    }
    return null;
  };
  const hint = () => {
    // Prefer the current phase.
    const here = phaseItems.find((n) => !verdicts.get(n.id)?.ok);
    const target = here ? { n: here, v: verdicts.get(here.id)!, p: phases.find((p) => p.id === phase)! } : firstProblem();
    if (!target) {
      setMessage({ text: "Nothing left to fix: your diagram matches the model answer.", tone: "good" });
      return;
    }
    setPhase(target.p.id);
    setMarks(true);
    if (state.placed[target.n.id]) setSelected({ type: "node", id: target.n.id });
    setMessage({ text: `${target.n.label}: ${target.v.problems[0]}`, tone: "info" });
  };
  const showMe = () => {
    if (selected?.type !== "node") return;
    const n = byId.get(selected.id)!;
    setState(solveNode(model, state, selected.id));
    setMarks(true);
    setMessage({ text: `${n.label}: ${n.note ?? ER_KIND_INFO[n.kind].meaning}`, tone: "good" });
  };

  /* ---------- drawing ---------- */
  const placedIds = Object.keys(state.placed).filter((id) => byId.has(id));
  const node = (id: string): ERNode => byId.get(id)!;
  const selNode = selected?.type === "node" ? byId.get(selected.id) : undefined;
  const selPlaced = selNode ? state.placed[selNode.id] : undefined;
  const selConn = selected?.type === "conn" ? state.conns.find((c) => c.id === selected.id) : undefined;
  const pairCount = (c: Conn) => state.conns.filter((x) => x.from === c.from && x.to === c.to);

  const updateConn = (patch: Partial<Conn>) => {
    if (!selConn) return;
    setState({ ...state, conns: state.conns.map((c) => (c.id === selConn.id ? { ...c, ...patch } : c)) });
  };

  const btn = "min-h-8 rounded-[var(--radius-sm)] border px-2.5 text-sm font-medium transition-colors disabled:opacity-40";
  const pick = (on: boolean) => `${btn} ${on ? "border-accent bg-accent text-white" : "border-card-border bg-card text-heading hover:border-accent"}`;
  const toneClass = message?.tone === "good" ? "bg-success-bg text-success" : message?.tone === "bad" ? "bg-error-bg text-error" : "bg-card text-body";
  const allDone = correct === total;

  return (
    <div ref={root} className="space-y-3">
      {/* Phases */}
      <ol className="grid gap-1.5 sm:grid-cols-4" aria-label="Build phases">
        {phases.map((p) => {
          const items = phaseNodes(model, p.id);
          const ok = items.filter((n) => verdicts.get(n.id)?.ok).length;
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={phase === p.id}
                onClick={() => setPhase(p.id)}
                className={`h-full w-full rounded-[var(--radius-sm)] border px-2 py-1.5 text-left text-xs transition-colors ${
                  phase === p.id ? "border-accent bg-accent text-white" : ok === items.length ? "border-success bg-success-bg text-heading" : "border-card-border bg-card text-heading hover:border-accent"
                }`}
              >
                <span className="block font-semibold">{p.title}</span>
                <span className="font-mono">
                  {marks ? `${ok}/${items.length} correct` : `${items.filter((n) => state.placed[n.id]).length}/${items.length} placed`}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-body">{phases.find((p) => p.id === phase)?.goal}</p>

      {requirements && (
        <details className="rounded-[var(--radius-sm)] border border-card-border bg-card px-3 py-2 text-sm">
          <summary className="cursor-pointer font-medium text-heading">Requirements (keep these open while you build)</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-body">
            {requirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </details>
      )}

      {/* Tray */}
      <div className="rounded-[var(--radius-sm)] border border-dashed border-accent bg-accent-bg/30 p-2.5">
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-secondary">Parts to place · drag onto the canvas or tap</p>
        <div className="flex flex-wrap gap-1.5">
          {phaseItems.map((n) => {
            const on = !!state.placed[n.id];
            const owner = isAttribute(n.kind) && n.parent ? byId.get(n.parent) : undefined;
            const ctx = owner && !isAttribute(owner.kind) && phase === "attributes" ? ` · ${owner.label}` : "";
            return (
              <button
                key={n.id}
                type="button"
                disabled={on}
                onPointerDown={(e) => !on && onTrayDown(e, n.id)}
                onKeyDown={(e) => {
                  if (!on && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    place(n.id, visibleCentre());
                  }
                }}
                title={on ? "Already on the canvas" : "Drag onto the canvas, or tap to drop it in view"}
                className={`min-h-8 touch-none select-none rounded-full border px-2.5 font-mono text-xs transition-colors ${
                  on ? "cursor-default border-card-border text-secondary line-through opacity-50" : "cursor-grab border-accent bg-card text-heading hover:bg-accent-bg"
                }`}
              >
                {n.label}
                {ctx && <span className="font-sans text-secondary">{ctx}</span>}
              </button>
            );
          })}
        </div>
        {phase === "attributes" && <p className="mt-1.5 text-xs text-secondary">The entity after each name says whose attribute it is; you still decide its kind and connect it.</p>}
      </div>

      {/* Canvas + inspector */}
      <div
        className={expanded ? "fixed inset-0 z-50 flex flex-col gap-2 bg-background p-3" : "space-y-2"}
        role={expanded ? "dialog" : undefined}
        aria-modal={expanded || undefined}
        aria-label={expanded ? "ER builder, full screen" : undefined}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={pick(false)} onClick={() => setZoom(zoom === "fit" ? "large" : "fit")}>
            {zoom === "fit" ? "🔍 Zoom in" : "Fit to width"}
          </button>
          <button type="button" className={`${btn} border-accent text-accent hover:bg-accent-bg`} onClick={() => setExpanded(!expanded)} aria-pressed={expanded}>
            {expanded ? "✕ Close full screen" : "⤢ Full screen"}
          </button>
          <span className="ml-auto font-mono text-xs text-secondary">
            {marks ? `${correct}/${total} parts correct` : `${placedIds.length}/${total} parts placed`}
          </span>
        </div>

        <div className={`grid gap-2 ${expanded ? "min-h-0 flex-1 lg:grid-cols-[1fr_300px]" : "lg:grid-cols-[1fr_260px]"}`}>
          <div ref={scroller} className={`relative overflow-auto rounded-[var(--radius-sm)] border border-card-border bg-card ${expanded ? "min-h-0" : "max-h-[70vh]"}`}>
            <svg
              ref={svgRef}
              viewBox={`0 0 ${model.width} ${model.height}`}
              className="block touch-none select-none"
              style={zoom === "fit" ? { width: "100%", height: "auto", minWidth: 560 } : { width: model.width * 0.85, height: model.height * 0.85 }}
              onPointerMove={onCanvasMove}
              onPointerUp={onCanvasUp}
              onPointerDown={() => setSelected(null)}
              role="application"
              aria-label="ER diagram canvas"
            >
              <defs>
                <pattern id="erb-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <circle cx="1" cy="1" r="1" fill="var(--card-border)" />
                </pattern>
              </defs>
              <rect width={model.width} height={model.height} fill="url(#erb-grid)" />
              {!placedIds.length && (
                <text x={model.width / 2} y={model.height / 2} textAnchor="middle" fontSize={22} fill="var(--secondary)">
                  Drag the parts from the tray above onto this canvas
                </text>
              )}

              {/* Connections */}
              {state.conns.map((c) => {
                const a = state.placed[c.from],
                  b = state.placed[c.to];
                if (!a || !b) return null;
                const isRel = !isAttribute(a.kind ?? "attr");
                const twins = pairCount(c);
                const k = twins.length > 1 ? (twins.indexOf(c) === 0 ? -1 : 1) : 0;
                const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
                const nx = (-(b.y - a.y) / len) * 14 * k,
                  ny = ((b.x - a.x) / len) * 14 * k;
                const x1 = a.x + nx,
                  y1 = a.y + ny,
                  x2 = b.x + nx,
                  y2 = b.y + ny;
                const sel = selected?.type === "conn" && selected.id === c.id;
                const stroke = sel ? "var(--accent)" : "var(--heading)";
                const off = 2.6,
                  px = -(y2 - y1) / len,
                  py = (x2 - x1) / len;
                const t = Math.min(0.42, 70 / len);
                const lx = x1 + (x2 - x1) * (1 - t) + px * 12,
                  ly = y1 + (y2 - y1) * (1 - t) + py * 12;
                return (
                  <g
                    key={c.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (isRel) setSelected({ type: "conn", id: c.id });
                    }}
                    style={{ cursor: isRel ? "pointer" : "default" }}
                  >
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={14} />
                    {isRel && c.total ? (
                      <>
                        <line x1={x1 + px * off} y1={y1 + py * off} x2={x2 + px * off} y2={y2 + py * off} stroke={stroke} strokeWidth={sel ? 2 : 1.4} />
                        <line x1={x1 - px * off} y1={y1 - py * off} x2={x2 - px * off} y2={y2 - py * off} stroke={stroke} strokeWidth={sel ? 2 : 1.4} />
                      </>
                    ) : (
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={isRel ? stroke : "var(--secondary)"} strokeWidth={sel ? 2.4 : isRel ? 1.4 : 1.2} />
                    )}
                    {isRel && (
                      <text x={lx} y={ly + 5} textAnchor="middle" fontSize={15} fontWeight={800} fill={c.card ? "var(--accent)" : "var(--error)"}>
                        {c.card ?? "?"}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Wire being dragged */}
              {wire && state.placed[wire.from] && (
                <line x1={state.placed[wire.from].x} y1={state.placed[wire.from].y} x2={wire.to.x} y2={wire.to.y} stroke="var(--accent)" strokeWidth={2} strokeDasharray="6 4" pointerEvents="none" />
              )}

              {/* Shapes */}
              {placedIds.map((id) => {
                const p = state.placed[id];
                const n = node(id);
                const sz = half(p.kind, n.label);
                const sel = selected?.type === "node" && selected.id === id;
                const v = verdicts.get(id);
                return (
                  <g key={id} data-node={id} onPointerDown={(e) => onShapeDown(e, id)} onPointerUp={() => onShapeUp(id)} style={{ cursor: "grab" }}>
                    {/* Opaque underlay so lines never show through a label. */}
                    {p.kind === null ? (
                      <>
                        <rect x={p.x - sz.w} y={p.y - sz.h} width={sz.w * 2} height={sz.h * 2} rx={10} fill="var(--card)" stroke="var(--secondary)" strokeDasharray="5 4" strokeWidth={1.4} />
                        <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--heading)">
                          {n.label} ?
                        </text>
                      </>
                    ) : (
                      <>
                        {isAttribute(p.kind) ? (
                          <ellipse cx={p.x} cy={p.y} rx={sz.w} ry={sz.h} fill="var(--card)" />
                        ) : p.kind === "rel" || p.kind === "idrel" ? (
                          <path d={`M${p.x},${p.y - sz.h} L${p.x + sz.w},${p.y} L${p.x},${p.y + sz.h} L${p.x - sz.w},${p.y} Z`} fill="var(--card)" />
                        ) : (
                          <rect x={p.x - sz.w} y={p.y - sz.h} width={sz.w * 2} height={sz.h * 2} fill="var(--card)" />
                        )}
                        <ERShape node={{ ...n, kind: p.kind }} at={p} stroke={sel ? "var(--accent)" : "var(--heading)"} strokeWidth={sel ? 2.6 : 1.4} />
                      </>
                    )}
                    {marks && v && (
                      <g pointerEvents="none">
                        <circle cx={p.x + sz.w - 2} cy={p.y - sz.h - 2} r={9} fill={v.ok ? "var(--success)" : "var(--error)"} />
                        <text x={p.x + sz.w - 2} y={p.y - sz.h + 2.5} textAnchor="middle" fontSize={12} fontWeight={800} fill="white">
                          {v.ok ? "✓" : "!"}
                        </text>
                      </g>
                    )}
                    {sel && p.kind && (
                      <g onPointerDown={(e) => onHandleDown(e, id)} style={{ cursor: "crosshair" }}>
                        <circle cx={p.x - sz.w - 12} cy={p.y} r={11} fill="var(--accent)" />
                        <text x={p.x - sz.w - 12} y={p.y + 5} textAnchor="middle" fontSize={16} fontWeight={800} fill="white" pointerEvents="none">
                          +
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Inspector */}
          <aside className="space-y-2 rounded-[var(--radius-sm)] border border-card-border bg-card p-3 text-sm" aria-label="Selected part">
            {selNode && selPlaced ? (
              <>
                <p className="font-mono font-bold text-heading">{selNode.label}</p>
                <p className="text-xs font-semibold uppercase tracking-wide text-secondary">What is it?</p>
                <div className="flex flex-wrap gap-1.5">
                  {KIND_CHOICES[categoryOf(selNode.kind)].map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={selPlaced.kind === k}
                      onClick={() => setState({ ...state, placed: { ...state.placed, [selNode.id]: { ...selPlaced, kind: k } } })}
                      className={`${pick(selPlaced.kind === k)} inline-flex items-center gap-1`}
                    >
                      <svg width="26" height="20" viewBox="0 0 32 28" aria-hidden="true">
                        <LegendIcon kind={k} />
                      </svg>
                      {ER_KIND_INFO[k].name}
                    </button>
                  ))}
                </div>
                {selPlaced.kind && (
                  <>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-secondary" htmlFor="erb-connect">
                      Connect to
                    </label>
                    <div className="flex gap-1.5">
                      <select
                        id="erb-connect"
                        className="min-w-0 flex-1 rounded border border-card-border bg-card px-1.5 py-1 text-sm text-heading"
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) doConnect(selNode.id, e.target.value);
                          e.target.value = "";
                        }}
                      >
                        <option value="">choose a shape…</option>
                        {placedIds
                          .filter((x) => x !== selNode.id)
                          .map((x) => (
                            <option key={x} value={x}>
                              {node(x).label}
                              {isAttribute(node(x).kind) && node(x).parent ? ` (${node(node(x).parent!).label})` : ""}
                            </option>
                          ))}
                      </select>
                    </div>
                    <p className="text-xs text-secondary">Or drag from the ⊕ handle on the shape to another shape.</p>
                  </>
                )}
                {marks && verdicts.get(selNode.id) && (
                  <div className={`rounded p-2 text-xs ${verdicts.get(selNode.id)!.ok ? "bg-success-bg text-success" : "bg-error-bg text-error"}`}>
                    {verdicts.get(selNode.id)!.ok ? "✓ Matches the model answer." : verdicts.get(selNode.id)!.problems.map((p) => <p key={p}>• {p}</p>)}
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button type="button" className={pick(false)} onClick={showMe}>
                    Show me
                  </button>
                  <button
                    type="button"
                    className={`${btn} border-error text-error hover:bg-error-bg`}
                    onClick={() => {
                      setState(removeNode(state, selNode.id));
                      setSelected(null);
                    }}
                  >
                    Remove
                  </button>
                </div>
              </>
            ) : selConn ? (
              <>
                <p className="font-mono font-bold text-heading">
                  {node(selConn.from).label} — {node(selConn.to).label}
                </p>
                <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Cardinality on this line</p>
                <div className="flex gap-1.5">
                  {(["1", "N", "M"] as const).map((c) => (
                    <button key={c} type="button" aria-pressed={selConn.card === c} className={pick(selConn.card === c)} onClick={() => updateConn({ card: c })}>
                      {c}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-secondary">
                  How many {node(selConn.to).label} entities can one instance on the other side relate to? Use M and N for &ldquo;many&rdquo;.
                </p>
                <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Participation of {node(selConn.to).label}</p>
                <div className="flex gap-1.5">
                  <button type="button" aria-pressed={!selConn.total} className={pick(!selConn.total)} onClick={() => updateConn({ total: false })}>
                    Partial ─
                  </button>
                  <button type="button" aria-pressed={!!selConn.total} className={pick(!!selConn.total)} onClick={() => updateConn({ total: true })}>
                    Total ═
                  </button>
                </div>
                <button
                  type="button"
                  className={`${btn} border-error text-error hover:bg-error-bg`}
                  onClick={() => {
                    setState({ ...state, conns: state.conns.filter((c) => c.id !== selConn.id) });
                    setSelected(null);
                  }}
                >
                  Remove line
                </button>
              </>
            ) : (
              <p className="text-secondary">Select a shape to choose its kind and connect it, or click a relationship line to set its cardinality and participation.</p>
            )}
          </aside>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className={`${btn} border-accent bg-accent text-white hover:opacity-90`} onClick={() => (setMarks(!marks), setMessage(null))} aria-pressed={marks}>
            {marks ? "Hide marks" : "✓ Check my diagram"}
          </button>
          <button type="button" className={pick(false)} onClick={hint}>
            💡 Hint
          </button>
          <button
            type="button"
            className={`${btn} ml-auto border-card-border text-secondary hover:border-accent`}
            onClick={() => {
              if (!window.confirm("Clear your diagram and start again?")) return;
              setState(EMPTY_BUILD);
              setSelected(null);
              setMarks(false);
              setMessage(null);
            }}
          >
            ↻ Start again
          </button>
        </div>
        <p className={`min-h-10 rounded-[var(--radius-sm)] px-3 py-2 text-sm ${toneClass}`} aria-live="polite">
          {allDone
            ? "🎉 Every part matches the model answer. Compare your layout with the finished diagram."
            : message?.text ?? (marks ? `${phaseOk} of ${phaseItems.length} parts in this phase are right. Select a part marked ! to see why.` : "Start by placing the parts of this phase.")}
        </p>
      </div>

      {ghost && (
        <div className="pointer-events-none fixed z-[60] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent bg-card px-2.5 py-1 font-mono text-xs text-heading shadow-lg" style={{ left: ghost.x, top: ghost.y }}>
          {byId.get(ghost.id)?.label}
        </div>
      )}
    </div>
  );
}
