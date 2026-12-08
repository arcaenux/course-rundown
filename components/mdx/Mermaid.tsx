"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTheme } from "./useTheme";
import { useNearViewport } from "./useNearViewport";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { useInView } from "@/components/anim/useInView";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Mermaid's id for a node ("flowchart-A-12") back to the name used in the chart ("A"). */
function nodeName(el: Element): string | null {
  const dataId = el.getAttribute("data-id");
  if (dataId) return dataId;
  const m = /^(?:[\w-]*?-)?flowchart-(.+)-\d+$/.exec(el.id);
  return m ? m[1] : null;
}

/** Mermaid's id for an edge ("L_A_B_0" or "L-A-B-0") to its two end names. */
function edgeEnds(el: Element): [string, string] | null {
  const id = el.getAttribute("data-id") ?? el.id;
  const m = /L[_-](.+?)[_-](.+?)[_-]\d+$/.exec(id);
  return m ? [m[1], m[2]] : null;
}

/**
 * A diagram written as Mermaid text, e.g.
 *   <Mermaid caption="How a p–n junction reaches equilibrium" chart={`flowchart LR
 *     A[Diffusion] --> B[Space charge] --> C[Drift] --> D[Equilibrium]`} />
 * Mermaid (~1 MB) is downloaded only when a lesson actually shows a diagram.
 * Once drawn, GSAP brings it to life: boxes pop in, arrows draw themselves and
 * pulses travel along them; hovering a box lights up the arrows it touches.
 * The source text doubles as the screen-reader description unless `description` is given.
 */
export default function Mermaid({ chart, caption, description }: { chart: string; caption: string; description?: string }) {
  const theme = useTheme();
  const id = useId().replace(/:/g, "");
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [replay, setReplay] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);
  const inView = useInView(ref);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    import("mermaid")
      .then(async ({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          theme: theme === "dark" ? "dark" : "default",
          securityLevel: "strict",
          fontFamily: "var(--font-sans)",
        });
        const { svg } = await mermaid.render(`mermaid-${id}-${theme}`, chart);
        if (!cancelled) setSvg(svg);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [chart, theme, id, near]);

  useGSAP(
    () => {
      const host = ref.current?.querySelector("svg");
      if (!host || !inView) return;
      const nodes = Array.from(host.querySelectorAll(".node, .cluster"));
      const edges = Array.from(host.querySelectorAll<SVGPathElement>(".edgePaths path, path.flowchart-link"));
      const labels = Array.from(host.querySelectorAll(".edgeLabel"));

      // Hover a box → its arrows light up, the others fade.
      const enter = (name: string) => {
        edges.forEach((e) => {
          const ends = edgeEnds(e);
          const on = ends ? ends.includes(name) : false;
          e.style.transition = "opacity 200ms, stroke-width 200ms";
          e.style.opacity = on ? "1" : "0.25";
          e.style.strokeWidth = on ? "3px" : "";
        });
      };
      const leave = () => edges.forEach((e) => ((e.style.opacity = ""), (e.style.strokeWidth = "")));
      const cleanups: (() => void)[] = [];
      host.querySelectorAll(".node").forEach((n) => {
        const name = nodeName(n);
        if (!name) return;
        const on = () => enter(name);
        n.addEventListener("pointerenter", on);
        n.addEventListener("pointerleave", leave);
        (n as SVGElement).style.cursor = "pointer";
        cleanups.push(() => {
          n.removeEventListener("pointerenter", on);
          n.removeEventListener("pointerleave", leave);
        });
      });

      if (prefersReducedMotion()) return () => cleanups.forEach((c) => c());

      const tl = gsap.timeline();
      tl.from(nodes, { autoAlpha: 0, scale: 0.85, y: 10, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(1.7)", stagger: 0.1 })
        .fromTo(edges, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.55, ease: "power2.inOut", stagger: 0.08 }, "-=0.25")
        .from(labels, { autoAlpha: 0, duration: 0.3, stagger: 0.05 }, "-=0.2");

      // A pulse per arrow, added next to the path so it shares its coordinates.
      const dots: SVGCircleElement[] = [];
      edges.forEach((path, i) => {
        if (!path.getTotalLength || path.getTotalLength() < 20) return;
        const dot = document.createElementNS(SVG_NS, "circle");
        dot.setAttribute("r", "3.5");
        dot.setAttribute("fill", "var(--highlight)");
        dot.setAttribute("stroke", "var(--ink)");
        dot.setAttribute("stroke-width", "0.8");
        dot.style.pointerEvents = "none";
        path.parentNode?.appendChild(dot);
        dots.push(dot);
        gsap.set(dot, { autoAlpha: 0 });
        gsap.to(dot, {
          motionPath: { path, align: path, alignOrigin: [0.5, 0.5] },
          autoAlpha: 1,
          duration: 2,
          ease: "none",
          repeat: -1,
          delay: tl.duration() + i * 0.3,
        });
      });
      return () => {
        cleanups.forEach((c) => c());
        dots.forEach((d) => d.remove());
      };
    },
    { scope: ref, dependencies: [svg, inView, replay], revertOnUpdate: true }
  );

  return (
    <figure className="not-prose my-6 space-y-2">
      <div className="relative">
        <div
          ref={ref}
          role="img"
          aria-label={`${caption}. ${description ?? "Diagram source: " + chart.replace(/\s+/g, " ")}`}
          className="flex min-h-32 items-center justify-center overflow-x-auto rounded-[var(--radius-md)] border border-card-border bg-card p-4 [&_.node]:transition-[filter] [&_.node:hover]:drop-shadow-[0_4px_10px_rgb(67_56_202/0.25)] [&_svg]:h-auto [&_svg]:max-w-full"
        >
          {svg ? (
            <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
          ) : failed ? (
            <pre className="whitespace-pre-wrap text-sm text-body">{chart}</pre>
          ) : (
            <p className="text-sm text-secondary">Drawing diagram…</p>
          )}
        </div>
        {svg && (
          <button
            type="button"
            onClick={() => setReplay((r) => r + 1)}
            className="absolute right-2 top-2 inline-flex min-h-8 items-center gap-1 rounded-full border border-card-border bg-card/90 px-2.5 text-xs font-medium text-secondary backdrop-blur transition-colors hover:border-accent hover:text-accent"
          >
            <span aria-hidden="true">↻</span> Replay
          </button>
        )}
      </div>
      <figcaption className="text-sm text-secondary">{caption}</figcaption>
    </figure>
  );
}
