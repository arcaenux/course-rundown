"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useNearViewport } from "@/components/mdx/useNearViewport";
import SimFrame from "@/components/sim/SimFrame";

const Lab = dynamic(() => import("./DopingLab"), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center text-sm text-secondary">Loading the lattice…</div>,
});

export default function DopingSim() {
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);

  return (
    <div ref={ref}>
      <SimFrame
        title="Try it: dope the silicon"
        intro="Switch between intrinsic, n-type and p-type silicon, then change the doping and the temperature and watch the majority and minority carriers respond."
        footnote="The lattice and the number of carriers are a schematic, not to scale: real silicon has about 5 × 10²² atoms per cm³, so even heavy doping (10¹⁸ cm⁻³) replaces only about one atom in fifty thousand."
      >
        {near ? <Lab /> : <div className="flex h-64 items-center justify-center text-sm text-secondary">Loading the lattice…</div>}
      </SimFrame>
    </div>
  );
}
