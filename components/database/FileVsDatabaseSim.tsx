"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

type Mode = "files" | "database";
const OLD = "Kumasi";
const NEW = "Accra";

/**
 * The UNIVERSITY example's problem, animated. In file processing the grades
 * office and the accounts office each keep their own copy of a student's
 * address; when only one office records the move, the copies disagree. In the
 * database approach both programs share one copy, so one update is seen by all.
 */
export default function FileVsDatabaseSim() {
  const root = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("files");
  const [grades, setGrades] = useState(OLD);
  const [accounts, setAccounts] = useState(OLD);
  const [shared, setShared] = useState(OLD);
  const { contextSafe } = useGSAP({ scope: root });

  const reset = (m: Mode) => {
    setMode(m);
    setGrades(OLD);
    setAccounts(OLD);
    setShared(OLD);
  };

  const update = contextSafe(() => {
    const reduce = prefersReducedMotion();
    const t = gsap.timeline({ defaults: { duration: reduce ? 0 : 0.6, ease: "power2.inOut" } });
    t.set(".fv-pkt", { autoAlpha: 1, attr: { cx: 150, cy: 70 } });
    if (mode === "files") {
      t.to(".fv-pkt", { attr: { cx: 150, cy: 250 } })
        .call(() => setGrades(NEW))
        .to(".fv-pkt", { autoAlpha: 0, duration: 0.2 })
        .fromTo(".fv-file-acc", { x: 0 }, { x: 5, repeat: 5, yoyo: true, duration: 0.07, clearProps: "x" }, "+=0.2")
        .fromTo(".fv-warn", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, ease: "back.out(2)", duration: 0.4 });
    } else {
      t.to(".fv-pkt", { attr: { cx: 300, cy: 250 } })
        .call(() => setShared(NEW))
        .to(".fv-pkt", { autoAlpha: 0, duration: 0.2 })
        .fromTo(".fv-db", { scale: 1, transformOrigin: "50% 50%" }, { scale: 1.06, yoyo: true, repeat: 1, duration: 0.2 })
        .fromTo(".fv-read", { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.5 }, "+=0.1")
        .fromTo(".fv-ok", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, ease: "back.out(2)", duration: 0.4 });
    }
  });

  const inconsistent = mode === "files" && grades !== accounts;
  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors";

  return (
    <SimFrame
      title="File processing vs the database approach"
      intro="Smith moves from Kumasi to Accra and tells only the grades office. Run the update in each approach and compare what the accounts office sees."
    >
      <div ref={root} className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Approach">
          {(["files", "database"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => reset(m)}
              className={`${btn} ${mode === m ? "border-accent bg-accent text-white" : "border-card-border bg-card text-heading hover:border-accent"}`}
            >
              {m === "files" ? "Traditional file processing" : "Database approach"}
            </button>
          ))}
        </div>

        <svg viewBox="0 0 600 360" className="block h-auto w-full rounded-[var(--radius-sm)] border border-card-border bg-card" aria-hidden="true">
          {/* Programs */}
          {[
            { x: 150, t: "Grades program", s: "transcripts" },
            { x: 450, t: "Accounts program", s: "fees" },
          ].map((p) => (
            <g key={p.t}>
              <rect x={p.x - 95} y={40} width={190} height={56} rx={12} fill="var(--accent-bg)" stroke="var(--accent)" strokeWidth={1.4} />
              <text x={p.x} y={64} textAnchor="middle" fontSize={13} fontWeight={650} fill="var(--heading)">
                {p.t}
              </text>
              <text x={p.x} y={82} textAnchor="middle" fontSize={11} fill="var(--secondary)">
                {p.s}
              </text>
            </g>
          ))}

          {mode === "files" ? (
            <>
              <line x1={150} y1={96} x2={150} y2={215} stroke="var(--secondary)" strokeWidth={1.4} />
              <line x1={450} y1={96} x2={450} y2={215} stroke="var(--secondary)" strokeWidth={1.4} />
              {[
                { x: 150, name: "GRADES file", addr: grades, cls: "fv-file-grades" },
                { x: 450, name: "ACCOUNTS file", addr: accounts, cls: "fv-file-acc" },
              ].map((f) => (
                <g key={f.name} className={f.cls}>
                  <path
                    d={`M${f.x - 95},215 h160 l30,30 v70 h-190 z`}
                    fill={inconsistent ? (f.addr === NEW ? "var(--success-bg)" : "var(--error-bg)") : "var(--card)"}
                    stroke="var(--heading)"
                    strokeWidth={1.3}
                  />
                  <text x={f.x} y={240} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--heading)">
                    {f.name}
                  </text>
                  <text x={f.x} y={268} textAnchor="middle" fontSize={12} fill="var(--body)">
                    Smith · 17 · CS
                  </text>
                  <text x={f.x} y={292} textAnchor="middle" fontSize={13} fontWeight={650} fill="var(--heading)">
                    Address: {f.addr}
                  </text>
                </g>
              ))}
              {(
                <g className="fv-warn" style={{ visibility: inconsistent ? "visible" : "hidden" }}>
                  <rect x={205} y={318} width={190} height={30} rx={15} fill="var(--error)" />
                  <text x={300} y={338} textAnchor="middle" fontSize={12} fontWeight={700} fill="white">
                    The two copies disagree!
                  </text>
                </g>
              )}
            </>
          ) : (
            <>
              <line x1={150} y1={96} x2={270} y2={210} stroke="var(--secondary)" strokeWidth={1.4} />
              <path className="fv-read" d="M330,210 L450,96" stroke={shared === NEW ? "var(--success)" : "var(--secondary)"} strokeWidth={shared === NEW ? 2.4 : 1.4} fill="none" />
              <g className="fv-db">
                <path d="M210,215 v80 a90,16 0 0 0 180,0 v-80" fill="var(--accent-bg)" stroke="var(--accent)" strokeWidth={1.4} />
                <ellipse cx={300} cy={215} rx={90} ry={16} fill="var(--accent-bg)" stroke="var(--accent)" strokeWidth={1.4} />
                <text x={300} y={252} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--heading)">
                  One shared database
                </text>
                <text x={300} y={274} textAnchor="middle" fontSize={12} fill="var(--body)">
                  STUDENT: Smith · 17 · CS
                </text>
                <text x={300} y={296} textAnchor="middle" fontSize={13} fontWeight={650} fill="var(--heading)">
                  Address: {shared}
                </text>
              </g>
              {(
                <g className="fv-ok" style={{ visibility: shared === NEW ? "visible" : "hidden" }}>
                  <rect x={420} y={118} width={150} height={28} rx={14} fill="var(--success)" />
                  <text x={495} y={137} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="white">
                    Sees Accra too ✓
                  </text>
                </g>
              )}
            </>
          )}
          <circle className="fv-pkt" r={8} cx={150} cy={70} fill="var(--highlight)" stroke="var(--ink)" style={{ visibility: "hidden" }} />
        </svg>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={update} className={`${btn} border-accent bg-accent text-white hover:opacity-90`}>
            ▶ Record the move at the grades office
          </button>
          <button type="button" onClick={() => reset(mode)} className={`${btn} border-card-border bg-card text-heading hover:border-accent`}>
            ↻ Reset
          </button>
        </div>
        <p className="min-h-12 rounded-[var(--radius-sm)] bg-card px-3 py-2 text-sm text-body" aria-live="polite">
          {mode === "files"
            ? inconsistent
              ? "Redundancy causes inconsistency: the same fact is stored twice, so it has to be updated twice. The accounts office will post Smith's fee bill to the old address."
              : "Each office defines its own file for its own program, so Smith's details are stored twice."
            : shared === NEW
              ? "Data is defined once and shared: one update, and every program sees the new address. The DBMS controls redundancy."
              : "Both programs read the same STUDENT record through the DBMS, so there is only one copy of the address."}
        </p>
      </div>
    </SimFrame>
  );
}
