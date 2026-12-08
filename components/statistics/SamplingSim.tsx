"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useNearViewport } from "@/components/mdx/useNearViewport";
import SimFrame from "@/components/sim/SimFrame";

const Lab = dynamic(() => import("./SamplingLab"), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center text-sm text-secondary">Loading the sampler…</div>,
});

export default function SamplingSim() {
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);

  return (
    <div ref={ref}>
      <SimFrame
        title="Try it: the Central Limit Theorem"
        intro="Pick a population, choose a sample size, then draw samples. Each bar counts one sample mean; the dashed curve is the Normal the theorem predicts."
        footnote="Each click really resamples the chosen population, so the histogram changes every time. Reset starts the same sequence again."
      >
        {near ? <Lab /> : <div className="flex h-64 items-center justify-center text-sm text-secondary">Loading the sampler…</div>}
      </SimFrame>
    </div>
  );
}
