"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

type Arch = "central" | "two" | "three";

type Box = { id: string; title: string; lines: string[] };
const ARCH: Record<Arch, { label: string; boxes: Box[]; hops: string[]; note: string }> = {
  central: {
    label: "Centralised",
    boxes: [
      { id: "term", title: "Display terminal", lines: ["no processing", "shows output only"] },
      { id: "main", title: "Mainframe", lines: ["user interface", "application programs", "DBMS + stored data"] },
    ],
    hops: [
      "A keystroke travels from the dumb terminal to the mainframe.",
      "Everything runs on the mainframe: the interface, the program and the DBMS.",
      "Only display information is sent back to the terminal.",
    ],
    note: "All the processing is in one place. Terminals had no processing power, so they only displayed what the central computer sent.",
  },
  two: {
    label: "Two-tier client/server",
    boxes: [
      { id: "client", title: "Client (PC)", lines: ["user interface", "application program", "ODBC / JDBC API"] },
      { id: "db", title: "Database server", lines: ["DBMS: query &", "transaction processing", "stored data"] },
    ],
    hops: [
      "The client program opens a connection through ODBC and sends an SQL query.",
      "The server runs the query and its transactions against the stored data.",
      "The result rows come back to the client, which formats and displays them.",
    ],
    note: "Interface and application programs move to the client; SQL is the dividing line. Simple, and works well with existing systems.",
  },
  three: {
    label: "Three-tier (web)",
    boxes: [
      { id: "client", title: "Client (browser)", lines: ["GUI / presentation", "some local rules"] },
      { id: "app", title: "Application / web server", lines: ["business rules", "checks credentials", "builds SQL"] },
      { id: "db", title: "Database server", lines: ["DBMS", "stored data"] },
    ],
    hops: [
      "The browser sends a request (not SQL) to the middle tier.",
      "The application server checks the user's credentials and applies the business rules.",
      "It sends database commands to the database server.",
      "The DBMS runs them and returns the data.",
      "The middle tier processes and filters the data, then passes it back to the browser for display.",
    ],
    note: "The middle tier stores the business rules and adds security by checking credentials before anything reaches the database. Split any layer further and you get an n-tier architecture.",
  },
};

const W = 680;

/**
 * Centralised, two-tier and three-tier DBMS architectures side by side.
 * A request packet hops between the tiers with a caption for each hop, so the
 * reader can see which machine does which part of the work.
 */
export default function TierArchitectureSim() {
  const root = useRef<HTMLDivElement>(null);
  const [arch, setArch] = useState<Arch>("three");
  const [hop, setHop] = useState(-1);
  const a = ARCH[arch];
  const n = a.boxes.length;
  const bw = n === 2 ? 220 : 190;
  const gap = (W - n * bw) / (n + 1);
  const cx = (i: number) => gap + bw / 2 + i * (bw + gap);
  const { contextSafe } = useGSAP({ scope: root, dependencies: [arch], revertOnUpdate: true });

  const run = contextSafe(() => {
    const reduce = prefersReducedMotion();
    const t = gsap.timeline({ defaults: { duration: reduce ? 0 : 0.75, ease: "power2.inOut" } });
    // A path of box indexes the packet visits, and the hop caption shown at each stop.
    const route = arch === "central" ? [0, 1, 1, 0] : arch === "two" ? [0, 1, 1, 0] : [0, 1, 1, 2, 2, 1, 0];
    const capAt = arch === "three" ? [0, 1, 2, 3, 4, 4] : [0, 1, 2];
    t.set(".ta-pkt", { autoAlpha: 1, attr: { cx: cx(0), cy: 74 }, fill: "var(--highlight)" });
    route.slice(1).forEach((idx, k) => {
      t.call(() => setHop(capAt[Math.min(k, capAt.length - 1)]));
      const back = k >= route.length / 2 - 1;
      t.to(".ta-pkt", { attr: { cx: cx(idx), cy: idx === route[k] ? 150 : 74 }, fill: back ? "var(--success)" : "var(--highlight)" });
      t.to(`.ta-box-${idx}`, { scale: 1.04, transformOrigin: "50% 50%", yoyo: true, repeat: 1, duration: reduce ? 0 : 0.15 });
    });
    t.call(() => setHop(a.hops.length - 1)).to(".ta-pkt", { autoAlpha: 0, duration: 0.3 }, "+=0.4");
  });

  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors";
  return (
    <SimFrame title="Where does the work happen?" intro="Pick an architecture and send a request. Watch which machine handles each part of it.">
      <div ref={root} className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Architecture">
          {(Object.keys(ARCH) as Arch[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={arch === k}
              onClick={() => {
                setArch(k);
                setHop(-1);
              }}
              className={`${btn} ${arch === k ? "border-accent bg-accent text-white" : "border-card-border bg-card text-heading hover:border-accent"}`}
            >
              {ARCH[k].label}
            </button>
          ))}
        </div>
        <svg viewBox={`0 0 ${W} 250`} className="block h-auto w-full rounded-[var(--radius-sm)] border border-card-border bg-card" aria-hidden="true">
          {a.boxes.slice(1).map((_, i) => (
            <g key={i}>
              <line x1={cx(i) + bw / 2} y1={110} x2={cx(i + 1) - bw / 2} y2={110} stroke="var(--secondary)" strokeWidth={1.6} strokeDasharray="6 5" />
              <text x={(cx(i) + cx(i + 1)) / 2} y={100} textAnchor="middle" fontSize={10.5} fill="var(--secondary)">
                network
              </text>
            </g>
          ))}
          {a.boxes.map((b, i) => (
            <g key={b.id} className={`ta-box-${i}`}>
              <rect x={cx(i) - bw / 2} y={40} width={bw} height={150} rx={14} fill={i === n - 1 ? "var(--accent-bg)" : "var(--card)"} stroke="var(--accent)" strokeWidth={1.4} />
              <text x={cx(i)} y={64} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--heading)">
                {b.title}
              </text>
              {b.lines.map((l, k) => (
                <text key={k} x={cx(i)} y={124 + k * 18} textAnchor="middle" fontSize={11.5} fill="var(--body)">
                  {l}
                </text>
              ))}
              <text x={cx(i)} y={222} textAnchor="middle" fontSize={10.5} fontWeight={700} letterSpacing="0.08em" fill="var(--secondary)">
                {arch === "central" ? (i === 0 ? "USER SIDE" : "CENTRAL") : `TIER ${i + 1}`}
              </text>
            </g>
          ))}
          <circle className="ta-pkt" r={9} cx={cx(0)} cy={74} fill="var(--highlight)" stroke="var(--ink)" style={{ visibility: "hidden" }} />
        </svg>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={run} className={`${btn} border-accent bg-accent text-white hover:opacity-90`}>
            ▶ Send a request
          </button>
        </div>
        <p className="min-h-12 rounded-[var(--radius-sm)] bg-card px-3 py-2 text-sm text-body" aria-live="polite">
          {hop >= 0 ? (
            <>
              <strong className="text-heading">Hop {hop + 1}.</strong> {a.hops[hop]}
            </>
          ) : (
            a.note
          )}
        </p>
      </div>
    </SimFrame>
  );
}
