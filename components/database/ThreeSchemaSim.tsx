"use client";

import { useId, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

const VIEWS = [
  { id: "reg", label: "Registrar view", fields: "Name, Student_number, Grades", x: 130 },
  { id: "acc", label: "Accounts view", fields: "Name, Fees_paid", x: 360 },
  { id: "web", label: "Student portal", fields: "Own transcript only", x: 590 },
] as const;

type ViewId = (typeof VIEWS)[number]["id"];
type Change = "none" | "physical" | "logical";

const STAGES = [
  "Pick a user group, then send its request down through the levels.",
  "External level: the request is written against this group's own view. It knows nothing else.",
  "External/conceptual mapping: the DBMS rewrites it against the conceptual schema (STUDENT, COURSE, GRADE_REPORT…).",
  "Conceptual/internal mapping: it is rewritten again into record and index operations on the internal schema.",
  "Stored database: the blocks are read from disk.",
  "The result climbs back up and is reformatted to match the user's view.",
];

const Y = { ext: 70, con: 200, int: 300, disk: 390 };

/**
 * The three-schema architecture as a live picture. A request token travels
 * from one external view down through the mappings to the stored data and back.
 * Two "what if" buttons show physical and logical data independence: which
 * levels have to change, and which stay untouched.
 */
export default function ThreeSchemaSim() {
  const root = useRef<HTMLDivElement>(null);
  const runId = `three-schema-${useId().replace(/:/g, "")}`;
  const [view, setView] = useState<ViewId>("reg");
  const [stage, setStage] = useState(0);
  const [change, setChange] = useState<Change>("none");
  const v = VIEWS.find((x) => x.id === view)!;

  const { contextSafe } = useGSAP({ scope: root });

  const send = contextSafe(() => {
    setChange("none");
    gsap.getById(runId)?.kill();
    const reduce = prefersReducedMotion();
    const t = gsap.timeline({ id: runId, defaults: { ease: "power2.inOut", duration: reduce ? 0 : 0.8 } });
    const token = ".ts-token";
    t.set(token, { attr: { cx: v.x, cy: Y.ext + 22 }, autoAlpha: 1, fill: "var(--highlight)" })
      .call(() => setStage(1))
      .to(token, { attr: { cy: Y.con - 26 } }, "+=0.5")
      .call(() => setStage(2))
      .to(".ts-map1", { stroke: "var(--accent)", strokeWidth: 3, duration: 0.2 }, "<")
      .to(token, { attr: { cx: 360, cy: Y.con } })
      .to(token, { attr: { cy: Y.int - 18 } }, "+=0.5")
      .call(() => setStage(3))
      .to(".ts-map2", { stroke: "var(--accent)", strokeWidth: 3, duration: 0.2 }, "<")
      .to(token, { attr: { cy: Y.disk - 12 } }, "+=0.5")
      .call(() => setStage(4))
      .to(".ts-disk", { scale: 1.06, transformOrigin: "50% 50%", yoyo: true, repeat: 1, duration: 0.2 })
      .to(token, { fill: "var(--success)", duration: 0.2 })
      .call(() => setStage(5))
      .to(token, { attr: { cy: Y.con } }, "+=0.3")
      .to(token, { attr: { cx: v.x, cy: Y.ext + 22 } })
      .to(".ts-map1, .ts-map2", { stroke: "var(--card-border)", strokeWidth: 1.6, duration: 0.3 })
      .to(`.ts-view-${view}`, { scale: 1.05, transformOrigin: "50% 50%", yoyo: true, repeat: 1, duration: 0.2 });
  });

  const what = contextSafe((c: Change) => {
    gsap.getById(runId)?.kill();
    setStage(0);
    setChange(c);
    gsap.set(".ts-token", { autoAlpha: 0 });
    if (prefersReducedMotion()) return;
    const target = c === "physical" ? ".ts-int" : ".ts-con";
    gsap.fromTo(target, { x: -4 }, { x: 4, repeat: 5, yoyo: true, duration: 0.06, clearProps: "x" });
    gsap.fromTo(".ts-check", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.4, ease: "back.out(2)", stagger: 0.08, delay: 0.3 });
  });

  const changed = (level: "ext" | "con" | "int") =>
    (change === "physical" && level === "int") || (change === "logical" && level === "con");
  const unchanged = (level: "ext" | "con" | "int") =>
    change !== "none" && !changed(level) && !(change === "logical" && level === "int");
  const band = (level: "ext" | "con" | "int") =>
    changed(level) ? "var(--warning-bg)" : unchanged(level) ? "var(--success-bg)" : "var(--card)";

  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors";

  return (
    <SimFrame
      title="The three-schema architecture"
      intro="Send a request from one user view and watch the DBMS map it down to the stored data and back. Then try a change to see data independence."
      footnote="Only the stored database really holds data; the three schemas are descriptions of it."
    >
      <div ref={root} className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="User group">
          {VIEWS.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={view === x.id}
              onClick={() => setView(x.id)}
              className={`${btn} ${view === x.id ? "border-accent bg-accent text-white" : "border-card-border bg-card text-heading hover:border-accent"}`}
            >
              {x.label}
            </button>
          ))}
        </div>

        <svg viewBox="0 0 720 440" className="block h-auto w-full rounded-[var(--radius-sm)] border border-card-border bg-card" aria-hidden="true">
          {/* Level labels */}
          {[
            ["EXTERNAL LEVEL", Y.ext],
            ["CONCEPTUAL LEVEL", Y.con],
            ["INTERNAL LEVEL", Y.int],
          ].map(([t, y]) => (
            <text key={t as string} x={12} y={(y as number) - 40} fontSize={10.5} fontWeight={700} letterSpacing="0.08em" fill="var(--secondary)">
              {t}
            </text>
          ))}

          {/* Mapping lines */}
          {VIEWS.map((x) => (
            <line key={x.id} className="ts-map1" x1={x.x} y1={Y.ext + 24} x2={360} y2={Y.con - 26} stroke="var(--card-border)" strokeWidth={1.6} strokeDasharray="5 4" />
          ))}
          <line className="ts-map2" x1={360} y1={Y.con + 26} x2={360} y2={Y.int - 22} stroke="var(--card-border)" strokeWidth={1.6} strokeDasharray="5 4" />
          <line x1={360} y1={Y.int + 22} x2={360} y2={Y.disk - 26} stroke="var(--card-border)" strokeWidth={1.6} />
          <text x={480} y={(Y.ext + Y.con) / 2 + 4} fontSize={11} fill="var(--secondary)">
            external/conceptual mapping
          </text>
          <text x={372} y={(Y.con + Y.int) / 2 + 4} fontSize={11} fill="var(--secondary)">
            conceptual/internal mapping
          </text>

          {/* External views */}
          {VIEWS.map((x) => (
            <g key={x.id} className={`ts-view-${x.id}`}>
              <rect
                x={x.x - 100}
                y={Y.ext - 24}
                width={200}
                height={48}
                rx={12}
                fill={band("ext")}
                stroke={view === x.id ? "var(--accent)" : "var(--card-border)"}
                strokeWidth={view === x.id ? 2.2 : 1.3}
              />
              <text x={x.x} y={Y.ext - 3} textAnchor="middle" fontSize={13} fontWeight={650} fill="var(--heading)">
                {x.label}
              </text>
              <text x={x.x} y={Y.ext + 14} textAnchor="middle" fontSize={11} fill="var(--secondary)">
                {x.fields}
              </text>
            </g>
          ))}

          {/* Conceptual */}
          <g className="ts-con">
            <rect x={140} y={Y.con - 26} width={440} height={52} rx={12} fill={band("con")} stroke="var(--accent)" strokeWidth={1.4} />
            <text x={360} y={Y.con - 4} textAnchor="middle" fontSize={13} fontWeight={650} fill="var(--heading)">
              Conceptual schema: the whole database
            </text>
            <text x={360} y={Y.con + 14} textAnchor="middle" fontSize={11} fill="var(--secondary)">
              {change === "logical" ? "STUDENT now also has Email (new attribute)" : "STUDENT, COURSE, SECTION, GRADE_REPORT, PREREQUISITE"}
            </text>
          </g>

          {/* Internal */}
          <g className="ts-int">
            <rect x={160} y={Y.int - 22} width={400} height={44} rx={12} fill={band("int")} stroke="var(--card-border)" strokeWidth={1.3} />
            <text x={360} y={Y.int - 3} textAnchor="middle" fontSize={13} fontWeight={650} fill="var(--heading)">
              Internal schema: storage &amp; access paths
            </text>
            <text x={360} y={Y.int + 13} textAnchor="middle" fontSize={11} fill="var(--secondary)">
              {change === "physical" ? "NEW: B⁺-tree index on Student_number, files moved to SSD" : "STUDENT records in heap file, 4 KB blocks"}
            </text>
          </g>

          {/* Disk */}
          <g className="ts-disk">
            <path d={`M310,${Y.disk - 20} v34 a50,10 0 0 0 100,0 v-34`} fill="var(--accent-bg)" stroke="var(--accent)" strokeWidth={1.4} />
            <ellipse cx={360} cy={Y.disk - 20} rx={50} ry={10} fill="var(--accent-bg)" stroke="var(--accent)" strokeWidth={1.4} />
            <text x={360} y={Y.disk + 8} textAnchor="middle" fontSize={11.5} fontWeight={650} fill="var(--heading)">
              Stored data
            </text>
          </g>

          {/* Independence ticks */}
          {(["ext", "con", "int"] as const).map((l) => (
                <g key={l} className="ts-check" style={{ visibility: unchanged(l) ? "visible" : "hidden" }}>
                  <circle cx={l === "ext" ? 700 : l === "con" ? 600 : 590} cy={Y[l]} r={11} fill="var(--success)" />
                  <path
                    d={`M${(l === "ext" ? 700 : l === "con" ? 600 : 590) - 5},${Y[l]} l4,4 l6,-8`}
                    fill="none"
                    stroke="white"
                    strokeWidth={2}
                  />
                </g>
              ))}

          <circle className="ts-token" r={9} cx={v.x} cy={Y.ext + 22} fill="var(--highlight)" stroke="var(--ink)" strokeWidth={1.2} style={{ visibility: "hidden" }} />
        </svg>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={send} className={`${btn} border-accent bg-accent text-white hover:opacity-90`}>
            ▶ Send request
          </button>
          <button type="button" onClick={() => what("physical")} className={`${btn} border-card-border bg-card text-heading hover:border-accent`}>
            Change the storage
          </button>
          <button type="button" onClick={() => what("logical")} className={`${btn} border-card-border bg-card text-heading hover:border-accent`}>
            Add an attribute
          </button>
        </div>

        <p className="min-h-12 rounded-[var(--radius-sm)] bg-card px-3 py-2 text-sm text-body" aria-live="polite">
          {change === "physical" ? (
            <>
              <strong className="text-heading">Physical data independence.</strong> Only the internal schema changed (amber). The DBMS updates the
              conceptual/internal mapping, so the conceptual schema and every external view stay exactly the same (green).
            </>
          ) : change === "logical" ? (
            <>
              <strong className="text-heading">Logical data independence.</strong> The conceptual schema gained an attribute (amber). Only the
              external/conceptual mappings are updated; the views and the programs written against them are unchanged (green).
            </>
          ) : (
            <>
              <strong className="text-heading">Step {stage} of 5.</strong> {STAGES[stage]}
            </>
          )}
        </p>
      </div>
    </SimFrame>
  );
}
