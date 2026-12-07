"use client";

import { Background, Controls, MarkerType, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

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

const NODE_W = 170;
const GAP_X = 60;
const GAP_Y = 110;

// React Flow 13 follows the page's CSS color-scheme, which the theme toggle sets.
export default function GraphCanvas({ nodes, edges, direction = "horizontal" }: GraphProps) {

  // Simple automatic layout: nodes go left→right (or top→bottom) in the order given,
  // unless a node sets its own row/col.
  const flowNodes: Node[] = nodes.map((n, i) => {
    const col = n.col ?? (direction === "horizontal" ? i : 0);
    const row = n.row ?? (direction === "horizontal" ? 0 : i);
    return {
      id: n.id,
      position: { x: col * (NODE_W + GAP_X), y: row * GAP_Y },
      data: {
        label: (
          <div className="text-center">
            <div className="text-sm font-semibold text-heading">{n.label}</div>
            {n.detail && <div className="mt-0.5 text-xs text-secondary">{n.detail}</div>}
          </div>
        ),
      },
      draggable: false,
      connectable: false,
      sourcePosition: direction === "horizontal" ? ("right" as Node["sourcePosition"]) : ("bottom" as Node["sourcePosition"]),
      targetPosition: direction === "horizontal" ? ("left" as Node["targetPosition"]) : ("top" as Node["targetPosition"]),
      style: {
        width: NODE_W,
        background: "var(--card)",
        border: "1.5px solid var(--accent)",
        borderRadius: 12,
        padding: 8,
      },
    };
  });

  const flowEdges: Edge[] = edges.map((e, i) => ({
    id: `e${i}`,
    source: e.from,
    target: e.to,
    label: e.label,
    animated: e.animated ?? true,
    markerEnd: { type: MarkerType.ArrowClosed, color: "var(--accent)" },
    style: { stroke: "var(--accent)", strokeWidth: 1.5 },
    labelStyle: { fill: "var(--body)", fontSize: 12 },
    labelBgStyle: { fill: "var(--card)" },
  }));

  return (
    <ReactFlow
      nodes={flowNodes}
      edges={flowEdges}
      fitView
      fitViewOptions={{ padding: 0.15 }}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      zoomOnScroll={false}
      preventScrolling={false}
      proOptions={{ hideAttribution: true }}
      minZoom={0.3}
    >
      <Background color="var(--card-border)" gap={18} />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}
