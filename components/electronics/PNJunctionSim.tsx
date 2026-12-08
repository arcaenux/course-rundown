"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useNearViewport } from "@/components/mdx/useNearViewport";
import SimFrame from "@/components/sim/SimFrame";

// Motion and the whole simulator are only downloaded when the lesson nears this
// point, the same pattern the charts and graphs use.
const Lab = dynamic(() => import("./PNJunctionLab"), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center text-sm text-secondary">Loading the junction…</div>,
});

export default function PNJunctionSim() {
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);

  return (
    <div ref={ref}>
      <SimFrame
        title="Try it: look inside the junction"
        intro="Slide the bias and watch the depletion region, the fixed ions and the barrier change. Positive bias is forward bias."
        footnote="Carrier numbers are exaggerated so the picture is readable; real doped silicon has far more atoms than carriers shown here."
      >
        {near ? <Lab /> : <div className="flex h-64 items-center justify-center text-sm text-secondary">Loading the junction…</div>}
      </SimFrame>
    </div>
  );
}
