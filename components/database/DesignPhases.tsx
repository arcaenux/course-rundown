"use client";

import { useRef, useState, type ReactNode } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

type Thread = "dept" | "number" | "manager" | "start";

const THREADS: { id: Thread; label: string }[] = [
  { id: "dept", label: "department" },
  { id: "number", label: "unique number" },
  { id: "manager", label: "the manager" },
  { id: "start", label: "start date" },
];

const PHASES = [
  {
    title: "Requirements collection & analysis",
    who: "Designers interview prospective users",
    output: "A written set of data and functional requirements",
  },
  {
    title: "Conceptual design",
    who: "Designers, checked with users",
    output: "A conceptual schema: an ER diagram",
  },
  {
    title: "Logical design (data model mapping)",
    who: "Designers, for the chosen kind of DBMS",
    output: "A relational schema with primary and foreign keys",
  },
  {
    title: "Physical design",
    who: "Designers and the DBA, for one specific DBMS",
    output: "Storage structures, indexes and access paths",
  },
];

/** Text that belongs to a thread; it lights up when that thread is picked. */
function T({ id, active, children }: { id: Thread; active: Thread | null; children: ReactNode }) {
  return (
    <span className={`inline-block rounded px-0.5 transition-colors ${active === id ? "dp-on bg-[var(--highlight-bg)] font-semibold text-heading ring-1 ring-[var(--highlight)]" : ""}`}>
      {children}
    </span>
  );
}

/**
 * The four phases of database design applied to one piece of the COMPANY requirements. Each phase
 * shows the thing it produces. Picking a thread (such as "start date") highlights how that one
 * requirement is carried from the interview notes to the ER diagram, the tables and the SQL.
 */
export default function DesignPhases() {
  const root = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState(0);
  const [thread, setThread] = useState<Thread | null>("manager");

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".dp-art"), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.35 });
      gsap.fromTo(q(".dp-on"), { scale: 0.9 }, { scale: 1, duration: 0.4, ease: "back.out(2.5)", stagger: 0.05, delay: 0.2, transformOrigin: "50% 50%" });
    },
    { scope: root, dependencies: [phase, thread], revertOnUpdate: true }
  );

  const on = (id: Thread) => thread === id;
  const svgStroke = (id: Thread) => (on(id) ? "var(--highlight)" : "var(--heading)");
  const svgWidth = (id: Thread) => (on(id) ? 3 : 1.3);

  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors";
  const P = PHASES[phase];

  return (
    <SimFrame
      title="The phases of database design, on the COMPANY example"
      intro="Step through the four phases and see what each one produces. Pick a thread to follow one requirement all the way from the interview to the SQL."
    >
      <div ref={root} className="space-y-3">
        <ol className="grid gap-1.5 sm:grid-cols-4" aria-label="Design phases">
          {PHASES.map((p, i) => (
            <li key={p.title}>
              <button
                type="button"
                aria-pressed={phase === i}
                onClick={() => setPhase(i)}
                className={`h-full w-full rounded-[var(--radius-sm)] border px-2 py-1.5 text-left text-xs transition-colors ${
                  phase === i ? "border-accent bg-accent text-white" : i < phase ? "border-accent bg-accent-bg text-heading" : "border-card-border bg-card text-heading hover:border-accent"
                }`}
              >
                <span className="block font-mono font-bold">{i + 1}</span>
                <span className="font-semibold">{p.title}</span>
              </button>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center gap-1.5 text-sm" role="group" aria-label="Follow a requirement">
          <span className="text-secondary">Follow:</span>
          {THREADS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={thread === t.id}
              onClick={() => setThread(thread === t.id ? null : t.id)}
              className={`min-h-8 rounded-full border px-2.5 text-xs font-medium transition-colors ${
                thread === t.id ? "border-[var(--highlight)] bg-[var(--highlight-bg)] text-heading" : "border-card-border bg-card text-body hover:border-accent"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="dp-art space-y-2 rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-secondary">
            Produces: {P.output} · {P.who}
          </p>

          {phase === 0 && (
            <blockquote className="border-l-2 border-accent pl-3 text-sm leading-relaxed text-body">
              “The company is organised into <T id="dept" active={thread}>departments</T>. Each department has a unique name, a <T id="number" active={thread}>unique number</T>, and
              a particular <T id="manager" active={thread}>employee who manages the department</T>. We keep track of the <T id="start" active={thread}>start date when that
              employee began managing</T> the department.”
            </blockquote>
          )}

          {phase === 1 && (
            <svg viewBox="0 0 560 210" className="mx-auto block h-auto w-full" role="img" aria-label="ER diagram: EMPLOYEE 1 to MANAGES to 1 DEPARTMENT, total participation of DEPARTMENT, MANAGES has Start_date, DEPARTMENT has keys Name and Number">
              {/* attributes */}
              {[
                { x: 470, y: 40, t: "Number", id: "number" as Thread },
                { x: 520, y: 175, t: "Name" },
                { x: 280, y: 185, t: "Start_date", id: "start" as Thread },
                { x: 70, y: 40, t: "Ssn" },
              ].map((a) => {
                const parent = a.t === "Start_date" ? { x: 280, y: 105 } : a.t === "Ssn" ? { x: 80, y: 105 } : { x: 470, y: 105 };
                const hl = a.id && on(a.id);
                return (
                  <g key={a.t}>
                    <line x1={parent.x} y1={parent.y} x2={a.x} y2={a.y} stroke="var(--secondary)" strokeWidth={1.2} />
                    <ellipse cx={a.x} cy={a.y} rx={a.t.length * 4.4 + 18} ry={17} fill={hl ? "var(--highlight-bg)" : "var(--card)"} stroke={a.id ? svgStroke(a.id) : "var(--heading)"} strokeWidth={a.id ? svgWidth(a.id) : 1.3} className={hl ? "dp-on" : undefined} />
                    <text x={a.x} y={a.y + 4.5} textAnchor="middle" fontSize={12.5} fill="var(--heading)">
                      {a.t}
                    </text>
                    {a.t !== "Start_date" && <line x1={a.x - a.t.length * 3.5} y1={a.y + 8} x2={a.x + a.t.length * 3.5} y2={a.y + 8} stroke="var(--heading)" />}
                  </g>
                );
              })}
              {/* links */}
              <line x1={130} y1={105} x2={235} y2={105} stroke={svgStroke("manager")} strokeWidth={svgWidth("manager")} />
              <line x1={325} y1={102.5} x2={415} y2={102.5} stroke="var(--heading)" strokeWidth={1.3} />
              <line x1={325} y1={107.5} x2={415} y2={107.5} stroke="var(--heading)" strokeWidth={1.3} />
              <text x={170} y={96} fontSize={14} fontWeight={700} fill="var(--accent)">
                1
              </text>
              <text x={380} y={94} fontSize={14} fontWeight={700} fill="var(--accent)">
                1
              </text>
              {/* entities and relationship */}
              <rect x={30} y={83} width={100} height={44} fill="var(--card)" />
              <rect x={30} y={83} width={100} height={44} fill={on("manager") ? "var(--highlight-bg)" : "var(--accent-bg)"} stroke={svgStroke("manager")} strokeWidth={svgWidth("manager")} className={on("manager") ? "dp-on" : undefined} />
              <text x={80} y={110} textAnchor="middle" fontSize={13} fontWeight={800} fill="var(--heading)">
                EMPLOYEE
              </text>
              <path d="M280,78 L325,105 L280,132 L235,105 Z" fill="var(--card)" />
              <path d="M280,78 L325,105 L280,132 L235,105 Z" fill="var(--highlight-bg)" stroke={svgStroke("manager")} strokeWidth={svgWidth("manager")} className={on("manager") ? "dp-on" : undefined} />
              <text x={280} y={109} textAnchor="middle" fontSize={11.5} fontWeight={800} fill="var(--heading)">
                MANAGES
              </text>
              <rect x={415} y={83} width={112} height={44} fill="var(--card)" />
              <rect x={415} y={83} width={112} height={44} fill={on("dept") ? "var(--highlight-bg)" : "var(--accent-bg)"} stroke={svgStroke("dept")} strokeWidth={svgWidth("dept")} className={on("dept") ? "dp-on" : undefined} />
              <text x={471} y={110} textAnchor="middle" fontSize={13} fontWeight={800} fill="var(--heading)">
                DEPARTMENT
              </text>
            </svg>
          )}

          {phase === 2 && (
            <div className="space-y-2 font-mono text-sm">
              <p className="text-heading">
                <T id="dept" active={thread}>DEPARTMENT</T>(<T id="number" active={thread}>
                  <u>Dnumber</u>
                </T>
                , Dname, <T id="manager" active={thread}>Mgr_ssn</T>, <T id="start" active={thread}>Mgr_start_date</T>)
              </p>
              <p className="text-heading">
                EMPLOYEE(<u>Ssn</u>, Fname, Lname, …)
              </p>
              <p className="font-sans text-xs text-secondary">
                Foreign key: <T id="manager" active={thread}>DEPARTMENT.Mgr_ssn → EMPLOYEE.Ssn</T>. The 1:1 MANAGES relationship became a foreign key on the
                total side (every department has a manager), and its attribute Start_date went with it.
              </p>
            </div>
          )}

          {phase === 3 && (
            <pre className="overflow-x-auto text-xs leading-relaxed text-heading">
              {"CREATE TABLE "}
              <T id="dept" active={thread}>DEPARTMENT</T>
              {" (\n  "}
              <T id="number" active={thread}>Dnumber        INT NOT NULL</T>
              {",\n  Dname          VARCHAR(15) NOT NULL UNIQUE,\n  "}
              <T id="manager" active={thread}>Mgr_ssn        CHAR(9) NOT NULL</T>
              {",\n  "}
              <T id="start" active={thread}>Mgr_start_date DATE</T>
              {",\n  "}
              <T id="number" active={thread}>PRIMARY KEY (Dnumber)</T>
              {",\n  "}
              <T id="manager" active={thread}>FOREIGN KEY (Mgr_ssn) REFERENCES EMPLOYEE(Ssn)</T>
              {"\n);\n-- physical choices: an index for fast look-ups by name\nCREATE INDEX dept_name_idx ON DEPARTMENT(Dname);"}
            </pre>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={phase === 0} onClick={() => setPhase(phase - 1)} className={`${btn} border-card-border bg-card text-heading hover:border-accent disabled:opacity-40`}>
            ← Previous phase
          </button>
          <button type="button" disabled={phase === 3} onClick={() => setPhase(phase + 1)} className={`${btn} border-accent bg-accent text-white hover:opacity-90 disabled:opacity-40`}>
            Next phase →
          </button>
          <span className="ml-auto text-xs text-secondary">Phase {phase + 1} of 4</span>
        </div>
      </div>
    </SimFrame>
  );
}
