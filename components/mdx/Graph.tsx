"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useNearViewport } from "./useNearViewport";
import type { GraphProps } from "./GraphCanvas";

// React Flow is only downloaded on lessons that contain a <Graph>.
const GraphCanvas = dynamic(() => import("./GraphCanvas"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-secondary">Loading graph…</div>,
});

/**
 * An interactive node graph (pipelines, trees, networks), e.g.
 *   <Graph title="A DC power supply" description="…"
 *     nodes={[{ id: "ac", label: "AC mains" }, { id: "t", label: "Transformer" }]}
 *     edges={[{ from: "ac", to: "t" }]} direction="horizontal" />
 * Nodes are laid out automatically in order; they can be panned and zoomed but not dragged
 * (dragging isn't needed to understand the graph — WCAG 2.5.7).
 */
export default function Graph(props: GraphProps) {
  const { title, description, nodes, edges, height = 260 } = props;
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);
  return (
    <figure className="not-prose my-6 space-y-2">
      <div
        ref={ref}
        className="overflow-hidden rounded-[var(--radius-md)] border border-card-border bg-card"
        style={{ height }}
        role="group"
        aria-label={`${title}. ${description}`}
      >
        {near ? <GraphCanvas {...props} /> : <div className="flex h-full items-center justify-center text-sm text-secondary">Loading graph…</div>}
      </div>
      <figcaption className="text-sm text-secondary">
        {title}
        <span className="sr-only">
          {" "}
          Nodes: {nodes.map((n) => n.label).join(", ")}. Connections:{" "}
          {edges.map((e) => `${nodes.find((n) => n.id === e.from)?.label} to ${nodes.find((n) => n.id === e.to)?.label}`).join("; ")}.
        </span>
      </figcaption>
    </figure>
  );
}
