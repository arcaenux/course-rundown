"use client";

import FlowDiagram, { type GraphProps } from "./FlowDiagram";

export type { GraphProps, GraphNode, GraphEdge } from "./FlowDiagram";

/**
 * An animated, steppable node graph (pipelines, trees, flows), e.g.
 *   <Graph title="A DC power supply" description="…"
 *     nodes={[{ id: "ac", label: "AC mains" }, { id: "t", label: "Transformer" }]}
 *     edges={[{ from: "ac", to: "t" }]} direction="horizontal" />
 * Nodes are laid out in order unless they set their own row/col. Drawn in SVG
 * and animated with GSAP (see FlowDiagram); no graph library is downloaded.
 */
export default function Graph(props: GraphProps) {
  const { title, description, nodes, edges } = props;
  return (
    <figure className="not-prose my-6 space-y-2">
      <div
        className="overflow-hidden rounded-[var(--radius-md)] border border-card-border bg-card"
        role="group"
        aria-label={`${title}. ${description}`}
      >
        <FlowDiagram {...props} />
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
