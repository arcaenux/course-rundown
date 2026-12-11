"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

type Job = "define" | "construct" | "manipulate" | "share";
type Node = "dba" | "reg" | "acc" | "dbms" | "cat" | "data";

const POS: Record<Node, { x: number; y: number }> = {
  dba: { x: 78, y: 48 },
  reg: { x: 78, y: 130 },
  acc: { x: 78, y: 212 },
  dbms: { x: 290, y: 130 },
  cat: { x: 480, y: 62 },
  data: { x: 480, y: 198 },
};

const JOBS: Record<
  Job,
  { label: string; paths: [Node, Node][]; actors: Node[]; touches: Node[]; code: string; result: string[]; explain: string }
> = {
  define: {
    label: "Defining",
    paths: [
      ["dba", "dbms"],
      ["dbms", "cat"],
    ],
    actors: ["dba"],
    touches: ["cat"],
    code: "CREATE TABLE STUDENT (\n  Name            VARCHAR(30),\n  Student_number  INT,\n  Class           INT,\n  Major           CHAR(4)\n);",
    result: ["Catalog: STUDENT has 4 columns", "Name string · Student_number integer", "Class integer · Major 4 characters", "Stored data: still empty"],
    explain:
      "Defining specifies the data types, structures and constraints. The DBMS stores the definition in the catalog as meta-data (data about data). No student data exists yet.",
  },
  construct: {
    label: "Constructing",
    paths: [
      ["dba", "dbms"],
      ["dbms", "data"],
    ],
    actors: ["dba"],
    touches: ["data"],
    code: "INSERT INTO STUDENT VALUES\n  ('Smith', 17, 1, 'CS'),\n  ('Brown',  8, 2, 'CS');",
    result: ["Stored data: 2 STUDENT records", "Smith · 17 · 1 · CS", "Brown · 8 · 2 · CS"],
    explain: "Constructing is storing the data itself on a storage medium that the DBMS controls.",
  },
  manipulate: {
    label: "Manipulating",
    paths: [
      ["reg", "dbms"],
      ["dbms", "cat"],
      ["dbms", "data"],
    ],
    actors: ["reg"],
    touches: ["cat", "data"],
    code: "SELECT Name\nFROM   STUDENT\nWHERE  Major = 'CS';",
    result: ["Result sent back to the registrar:", "Smith", "Brown"],
    explain:
      "Manipulating covers querying (retrieving data), updating (to reflect changes in the miniworld) and generating reports. The DBMS reads the catalog to understand STUDENT, then reads the stored records.",
  },
  share: {
    label: "Sharing",
    paths: [
      ["reg", "dbms"],
      ["acc", "dbms"],
      ["dbms", "data"],
    ],
    actors: ["reg", "acc"],
    touches: ["data"],
    code: "-- at the same moment\n-- Registrar:  SELECT * FROM STUDENT;\n-- Accounts:   UPDATE STUDENT\n--             SET Class = 3\n--             WHERE Student_number = 8;",
    result: ["Both programs use the one database at once.", "The DBMS's concurrency control keeps", "every reader and writer correct."],
    explain: "Sharing lets several users and programs access the database at the same time, without getting in each other's way.",
  },
};

const LABEL: Record<Node, [string, string]> = {
  dba: ["DBA", "defines & loads"],
  reg: ["Registrar app", "user program"],
  acc: ["Accounts app", "user program"],
  dbms: ["DBMS", "software"],
  cat: ["Catalog", "meta-data"],
  data: ["Stored data", "the records"],
};

/** Half-sizes of each node's shape, for stopping arrows at its edge. */
const HALF: Record<Node, [number, number]> = { dba: [70, 28], reg: [70, 28], acc: [70, 28], dbms: [66, 44], cat: [60, 40], data: [60, 40] };

/** An arrow from a to b that starts and ends on the edges of their shapes. */
function seg(a: Node, b: Node) {
  const p = POS[a],
    q = POS[b];
  const dx = q.x - p.x,
    dy = q.y - p.y;
  const cut = (n: Node) => Math.min(HALF[n][0] / Math.abs(dx || 1e-6), HALF[n][1] / Math.abs(dy || 1e-6));
  const ta = cut(a),
    tb = cut(b);
  return { x1: p.x + dx * ta, y1: p.y + dy * ta, x2: q.x - dx * tb, y2: q.y - dy * tb };
}

const ALL: [Node, Node][] = [
  ["dba", "dbms"],
  ["reg", "dbms"],
  ["acc", "dbms"],
  ["dbms", "cat"],
  ["dbms", "data"],
];

/**
 * The four jobs of a DBMS, on the course's UNIVERSITY database. Each job lights up who is involved
 * (DBA, user programs), what the DBMS touches (the catalog, the stored data), the actual SQL and
 * what changes. Pulses travel along the arrows that the job uses.
 */
export default function DbmsJobsDiagram() {
  const root = useRef<HTMLDivElement>(null);
  const [job, setJob] = useState<Job>("define");
  const j = JOBS[job];
  const active = (a: Node, b: Node) => j.paths.some(([x, y]) => x === a && y === b);
  const lit = (n: Node) => n === "dbms" || j.actors.includes(n) || j.touches.includes(n);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".dj-result > *"), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.3, delay: 0.5 });
      q(".dj-pulse").forEach((el, i) => {
        const { x1, y1, x2, y2 } = (el as Element as SVGElement).dataset;
        gsap.fromTo(
          el,
          { attr: { cx: Number(x1), cy: Number(y1) }, autoAlpha: 1 },
          { attr: { cx: Number(x2), cy: Number(y2) }, duration: 1.1, ease: "power1.inOut", repeat: -1, repeatDelay: 0.4, delay: i * 0.35 }
        );
      });
    },
    { scope: root, dependencies: [job], revertOnUpdate: true }
  );

  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors";
  return (
    <SimFrame
      title="The four jobs of a DBMS"
      intro="Pick a job to see who is involved, what the DBMS touches, and the SQL behind it, on the UNIVERSITY database."
    >
      <div ref={root} className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="DBMS job">
          {(Object.keys(JOBS) as Job[]).map((k, i) => (
            <button
              key={k}
              type="button"
              aria-pressed={job === k}
              onClick={() => setJob(k)}
              className={`${btn} ${job === k ? "border-accent bg-accent text-white" : "border-card-border bg-card text-heading hover:border-accent"}`}
            >
              {i + 1}. {JOBS[k].label}
            </button>
          ))}
        </div>

        <svg viewBox="0 0 560 260" className="block h-auto w-full rounded-[var(--radius-sm)] border border-card-border bg-card" aria-hidden="true">
          <defs>
            <marker id="dj-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
            </marker>
          </defs>
          {ALL.map(([a, b]) => {
            const s = seg(a, b);
            const on = active(a, b);
            return (
              <line
                key={a + b}
                {...s}
                stroke={on ? "var(--accent)" : "var(--card-border)"}
                strokeWidth={on ? 2.4 : 1.4}
                strokeDasharray={on ? undefined : "5 4"}
                markerEnd={on ? "url(#dj-arrow)" : undefined}
              />
            );
          })}
          {j.paths.map(([a, b]) => {
            const s = seg(a, b);
            return <circle key={`p${a}${b}`} className="dj-pulse" r={5} fill="var(--highlight)" stroke="var(--ink)" strokeWidth={0.8} data-x1={s.x1} data-y1={s.y1} data-x2={s.x2} data-y2={s.y2} cx={s.x1} cy={s.y1} style={{ visibility: "hidden" }} />;
          })}

          {(["dba", "reg", "acc"] as Node[]).map((n) => (
            <g key={n} style={{ opacity: lit(n) ? 1 : 0.4, transition: "opacity 250ms" }}>
              <rect x={POS[n].x - 66} y={POS[n].y - 24} width={132} height={48} rx={10} fill={lit(n) ? "var(--accent-bg)" : "var(--card)"} stroke={lit(n) ? "var(--accent)" : "var(--card-border)"} strokeWidth={1.4} />
              <text x={POS[n].x} y={POS[n].y - 3} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--heading)">
                {LABEL[n][0]}
              </text>
              <text x={POS[n].x} y={POS[n].y + 14} textAnchor="middle" fontSize={11} fill="var(--secondary)">
                {LABEL[n][1]}
              </text>
            </g>
          ))}

          <g>
            <rect x={POS.dbms.x - 62} y={POS.dbms.y - 40} width={124} height={80} rx={12} fill="var(--highlight-bg, var(--accent-bg))" stroke="var(--accent)" strokeWidth={2} />
            <text x={POS.dbms.x} y={POS.dbms.y - 6} textAnchor="middle" fontSize={15} fontWeight={800} fill="var(--heading)">
              DBMS
            </text>
            <text x={POS.dbms.x} y={POS.dbms.y + 14} textAnchor="middle" fontSize={11} fill="var(--secondary)">
              {j.label.toLowerCase()}
            </text>
          </g>

          {(["cat", "data"] as Node[]).map((n) => {
            const { x, y } = POS[n];
            const on = lit(n);
            return (
              <g key={n} style={{ opacity: on ? 1 : 0.4, transition: "opacity 250ms" }}>
                <path d={`M${x - 56},${y - 26} v48 a56,11 0 0 0 112,0 v-48`} fill={on ? "var(--accent-bg)" : "var(--card)"} stroke={on ? "var(--accent)" : "var(--card-border)"} strokeWidth={1.4} />
                <ellipse cx={x} cy={y - 26} rx={56} ry={11} fill={on ? "var(--accent-bg)" : "var(--card)"} stroke={on ? "var(--accent)" : "var(--card-border)"} strokeWidth={1.4} />
                <text x={x} y={y + 4} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--heading)">
                  {LABEL[n][0]}
                </text>
                <text x={x} y={y + 20} textAnchor="middle" fontSize={11} fill="var(--secondary)">
                  {LABEL[n][1]}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="grid gap-3 sm:grid-cols-2">
          <pre className="overflow-x-auto rounded-[var(--radius-sm)] border border-card-border bg-card p-3 font-mono text-xs leading-relaxed text-heading">{j.code}</pre>
          <div className="dj-result space-y-1 rounded-[var(--radius-sm)] border border-accent bg-accent-bg/50 p-3 text-sm text-body">
            {j.result.map((r, i) => (
              <p key={i} className={i === 0 ? "font-semibold text-heading" : "font-mono text-xs"}>
                {r}
              </p>
            ))}
          </div>
        </div>
        <p className="min-h-12 rounded-[var(--radius-sm)] bg-card px-3 py-2 text-sm text-body" aria-live="polite">
          <strong className="text-heading">{j.label}.</strong> {j.explain}
        </p>
      </div>
    </SimFrame>
  );
}
