"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

type Split = 2 | 3 | 4;

const LAYERS = [
  { id: "pres", name: "Presentation", jobs: "display, data entry, the GUI" },
  { id: "logic", name: "Business logic", jobs: "business rules, credential checks, building queries" },
  { id: "web", name: "Web serving", jobs: "accepting HTTP requests, sending pages" },
  { id: "data", name: "Data management", jobs: "the DBMS: queries, transactions, storage" },
] as const;

/** Which machine runs each layer, for each number of tiers. */
const MACHINES: Record<Split, { name: string; layers: string[] }[]> = {
  2: [
    { name: "Client PC", layers: ["pres", "logic"] },
    { name: "Database server", layers: ["data"] },
  ],
  3: [
    { name: "Client (browser)", layers: ["pres"] },
    { name: "Application / web server", layers: ["logic", "web"] },
    { name: "Database server", layers: ["data"] },
  ],
  4: [
    { name: "Client (browser)", layers: ["pres"] },
    { name: "Web server", layers: ["web"] },
    { name: "Application server", layers: ["logic"] },
    { name: "Database server", layers: ["data"] },
  ],
};

const NOTES: Record<Split, string> = {
  2: "Two-tier: the user interface and the application programs run on the client and send SQL to the server through ODBC or JDBC. There is no web layer.",
  3: "Three-tier: a middle tier holds the business rules and checks credentials before anything reaches the database. The browser only presents.",
  4: "n-tier: split a layer onto its own machine and you add a tier. Here the web server and the application server are separate, giving four tiers. Each tier can run on the hardware and OS that suit it and be managed on its own.",
};

/**
 * Layers versus tiers. The three logical layers (presentation, business logic, data management,
 * plus web serving) stay the same; choosing two, three or four tiers moves the machine boundaries
 * around them.
 */
export default function TierLayers() {
  const root = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState<Split>(3);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(".tl-machine", { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.1, ease: "power2.out" });
    },
    { scope: root, dependencies: [split], revertOnUpdate: true }
  );

  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors";
  return (
    <SimFrame
      title="Layers stay, tiers move"
      intro="The work is always split into the same logical layers. The number of tiers is how many separate machines those layers are spread over."
    >
      <div ref={root} className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Number of tiers">
          {([2, 3, 4] as Split[]).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={split === n}
              onClick={() => setSplit(n)}
              className={`${btn} ${split === n ? "border-accent bg-accent text-white" : "border-card-border bg-card text-heading hover:border-accent"}`}
            >
              {n === 4 ? "4 tiers (n-tier)" : `${n} tiers`}
            </button>
          ))}
        </div>

        <ol className="space-y-0" aria-label={`${split} tiers`}>
          {MACHINES[split].map((m, i) => (
            <li key={m.name}>
              <div className="tl-machine rounded-[var(--radius-sm)] border-2 border-accent bg-card p-2.5">
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-accent">
                  Tier {i + 1} · {m.name}
                </p>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {m.layers.map((id) => {
                    const L = LAYERS.find((l) => l.id === id)!;
                    return (
                      <div key={id} className="rounded border border-card-border bg-accent-bg/40 px-2 py-1">
                        <p className="text-sm font-semibold text-heading">{L.name}</p>
                        <p className="text-xs text-secondary">{L.jobs}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
              {i < MACHINES[split].length - 1 && (
                <p aria-hidden="true" className="py-1 text-center text-xs text-secondary">
                  ⇅ network
                </p>
              )}
            </li>
          ))}
        </ol>

        <p className="min-h-12 rounded-[var(--radius-sm)] bg-card px-3 py-2 text-sm text-body" aria-live="polite">
          {NOTES[split]}
        </p>
      </div>
    </SimFrame>
  );
}
