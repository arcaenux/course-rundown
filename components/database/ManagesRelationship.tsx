"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

type View = "schema" | "instances";
type Focus = "cardinality" | "participation" | "attribute" | null;

const EMPLOYEES = ["Smith", "Wong", "Zelaya", "Wallace", "Borg"];
const DEPARTMENTS = ["Research", "Administration", "Headquarters"];
/** Who manages which department, and since when (the COMPANY sample data). */
const MANAGES: { e: string; d: string; since: string }[] = [
  { e: "Wong", d: "Research", since: "1988-05-22" },
  { e: "Wallace", d: "Administration", since: "1995-01-01" },
  { e: "Borg", d: "Headquarters", since: "1981-06-19" },
];

const FOCUS_TEXT: Record<Exclude<Focus, null>, string> = {
  cardinality:
    "Cardinality ratio 1:1. Read it from each side: one employee manages at most one department, and one department has at most one manager. With 1 on both lines, MANAGES pairs each manager with exactly one department.",
  participation:
    "Participation. EMPLOYEE's line is single: participation is partial, because not every employee manages. DEPARTMENT's line is double: participation is total, because every department must have a manager.",
  attribute:
    "Start_date is an attribute of the relationship, not of either entity: it describes one employee managing one department. (Because MANAGES is 1:1 it could also be moved to DEPARTMENT, which is what the relational mapping does.)",
};

/**
 * How to read one relationship type, MANAGES, in Chen notation, and what it means for the actual
 * employees and departments. Focus buttons highlight the cardinality numbers, the single/double
 * lines or the relationship attribute; the instance view shows the relationship set, and a second
 * manager for Research shows what the 1:1 constraint rules out.
 */
export default function ManagesRelationship() {
  const root = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("schema");
  const [focus, setFocus] = useState<Focus>(null);
  const [broken, setBroken] = useState(false);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".mr-hl"), { autoAlpha: 0.2 }, { autoAlpha: 1, duration: 0.25, repeat: 3, yoyo: true });
      gsap.fromTo(q(".mr-link"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.6, stagger: 0.15 });
      gsap.fromTo(q(".mr-bad"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.5 });
    },
    { scope: root, dependencies: [view, focus, broken], revertOnUpdate: true }
  );

  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors";
  const pick = (on: boolean) => `${btn} ${on ? "border-accent bg-accent text-white" : "border-card-border bg-card text-heading hover:border-accent"}`;
  const hl = (f: Focus) => focus === f;
  const ink = (f: Focus) => (hl(f) ? "var(--accent)" : "var(--heading)");

  const ey = (i: number) => 36 + i * 46;
  const dy = (i: number) => 60 + i * 70;
  const managerOf = (d: string) => MANAGES.find((m) => m.d === d)?.e;

  return (
    <SimFrame
      title="Reading one relationship: MANAGES"
      intro="Read the notation on the schema, then switch to the instances to see what it says about real employees and departments."
    >
      <div ref={root} className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "schema"} className={pick(view === "schema")} onClick={() => setView("schema")}>
            Schema (Chen notation)
          </button>
          <button
            type="button"
            aria-pressed={view === "instances"}
            className={pick(view === "instances")}
            onClick={() => {
              setView("instances");
              setBroken(false);
            }}
          >
            Instances (the relationship set)
          </button>
        </div>

        {view === "schema" ? (
          <>
            <svg viewBox="0 0 560 200" className="block h-auto w-full rounded-[var(--radius-sm)] border border-card-border bg-card" role="img" aria-label="EMPLOYEE, single line labelled 1, MANAGES diamond with attribute Start_date, double line labelled 1, DEPARTMENT">
              <g className={hl("participation") ? "mr-hl" : undefined}>
                <line x1={150} y1={90} x2={230} y2={90} stroke={ink("participation")} strokeWidth={hl("participation") ? 2.6 : 1.5} />
                <line x1={330} y1={87} x2={410} y2={87} stroke={ink("participation")} strokeWidth={hl("participation") ? 2.2 : 1.5} />
                <line x1={330} y1={93} x2={410} y2={93} stroke={ink("participation")} strokeWidth={hl("participation") ? 2.2 : 1.5} />
              </g>
              {hl("participation") && (
                <>
                  <text x={190} y={115} textAnchor="middle" fontSize={11} fill="var(--accent)">
                    partial
                  </text>
                  <text x={370} y={115} textAnchor="middle" fontSize={11} fill="var(--accent)">
                    total
                  </text>
                </>
              )}
              <g className={hl("cardinality") ? "mr-hl" : undefined} fontSize={hl("cardinality") ? 20 : 15} fontWeight={800} fill={hl("cardinality") ? "var(--accent)" : "var(--heading)"}>
                <text x={172} y={80}>
                  1
                </text>
                <text x={382} y={78}>
                  1
                </text>
              </g>
              <line x1={280} y1={118} x2={280} y2={150} stroke={ink("attribute")} strokeWidth={1.3} />
              <g className={hl("attribute") ? "mr-hl" : undefined}>
                <ellipse cx={280} cy={168} rx={58} ry={19} fill={hl("attribute") ? "var(--accent-bg)" : "var(--card)"} stroke={ink("attribute")} strokeWidth={hl("attribute") ? 2.4 : 1.3} />
                <text x={280} y={172.5} textAnchor="middle" fontSize={12.5} fill="var(--heading)">
                  Start_date
                </text>
              </g>
              <rect x={40} y={68} width={110} height={44} fill="var(--card)" />
              <rect x={40} y={68} width={110} height={44} fill="var(--accent-bg)" stroke="var(--heading)" strokeWidth={1.5} />
              <text x={95} y={95} textAnchor="middle" fontSize={13.5} fontWeight={800} fill="var(--heading)">
                EMPLOYEE
              </text>
              <path d="M280,62 L330,90 L280,118 L230,90 Z" fill="var(--card)" />
              <path d="M280,62 L330,90 L280,118 L230,90 Z" fill="var(--highlight-bg)" stroke="var(--heading)" strokeWidth={1.5} />
              <text x={280} y={94} textAnchor="middle" fontSize={12} fontWeight={800} fill="var(--heading)">
                MANAGES
              </text>
              <rect x={410} y={68} width={120} height={44} fill="var(--card)" />
              <rect x={410} y={68} width={120} height={44} fill="var(--accent-bg)" stroke="var(--heading)" strokeWidth={1.5} />
              <text x={470} y={95} textAnchor="middle" fontSize={13.5} fontWeight={800} fill="var(--heading)">
                DEPARTMENT
              </text>
            </svg>
            <div className="flex flex-wrap gap-2" role="group" aria-label="What to read">
              {(["cardinality", "participation", "attribute"] as const).map((f) => (
                <button key={f} type="button" aria-pressed={focus === f} className={pick(focus === f)} onClick={() => setFocus(focus === f ? null : f)}>
                  {f === "cardinality" ? "Cardinality ratio" : f === "participation" ? "Participation" : "Relationship attribute"}
                </button>
              ))}
            </div>
            <p className="min-h-12 rounded-[var(--radius-sm)] bg-card px-3 py-2 text-sm text-body" aria-live="polite">
              {focus ? FOCUS_TEXT[focus] : "Pick a part of the notation to read. Each one answers a different question about MANAGES."}
            </p>
          </>
        ) : (
          <>
            <svg viewBox="0 0 560 270" className="block h-auto w-full rounded-[var(--radius-sm)] border border-card-border bg-card" role="img" aria-label="Wong manages Research, Wallace manages Administration, Borg manages Headquarters. Smith and Zelaya manage nothing.">
              <text x={80} y={18} textAnchor="middle" fontSize={11} fontWeight={700} letterSpacing="0.08em" fill="var(--secondary)">
                EMPLOYEE
              </text>
              <text x={280} y={18} textAnchor="middle" fontSize={11} fontWeight={700} letterSpacing="0.08em" fill="var(--secondary)">
                MANAGES
              </text>
              <text x={470} y={18} textAnchor="middle" fontSize={11} fontWeight={700} letterSpacing="0.08em" fill="var(--secondary)">
                DEPARTMENT
              </text>
              {MANAGES.map((m, k) => {
                const ei = EMPLOYEES.indexOf(m.e),
                  di = DEPARTMENTS.indexOf(m.d);
                const ry = dy(di);
                return (
                  <g key={m.e}>
                    <path className="mr-link" d={`M135,${ey(ei)} L262,${ry} M298,${ry} L405,${dy(di)}`} stroke="var(--accent)" strokeWidth={2} fill="none" />
                    <path d={`M280,${ry - 13} L298,${ry} L280,${ry + 13} L262,${ry} Z`} fill="var(--highlight-bg)" stroke="var(--heading)" strokeWidth={1.2} />
                    <text x={280} y={ry + 4} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--heading)">
                      r{k + 1}
                    </text>
                    <text x={280} y={ry + 28} textAnchor="middle" fontSize={10} fill="var(--secondary)">
                      since {m.since}
                    </text>
                  </g>
                );
              })}
              {broken && (
                <path className="mr-bad" d={`M135,${ey(0)} Q280,${ey(0) - 30} 405,${dy(0) - 8}`} stroke="var(--error)" strokeWidth={2.4} strokeDasharray="7 4" fill="none" />
              )}
              {EMPLOYEES.map((e, i) => {
                const manages = MANAGES.some((m) => m.e === e);
                return (
                  <g key={e}>
                    <rect x={25} y={ey(i) - 16} width={110} height={32} rx={8} fill={manages ? "var(--accent-bg)" : "var(--card)"} stroke={manages ? "var(--accent)" : "var(--card-border)"} strokeWidth={1.3} strokeDasharray={manages ? undefined : "4 3"} />
                    <text x={80} y={ey(i) + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={600} fill="var(--heading)">
                      {e}
                    </text>
                  </g>
                );
              })}
              {DEPARTMENTS.map((d, i) => (
                <g key={d}>
                  <rect x={405} y={dy(i) - 18} width={130} height={36} rx={8} fill="var(--accent-bg)" stroke={broken && i === 0 ? "var(--error)" : "var(--accent)"} strokeWidth={broken && i === 0 ? 2.4 : 1.3} />
                  <text x={470} y={dy(i) + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={600} fill="var(--heading)">
                    {d}
                  </text>
                </g>
              ))}
            </svg>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={`${btn} ${broken ? "border-error bg-error-bg text-error" : "border-card-border bg-card text-heading hover:border-accent"}`} aria-pressed={broken} onClick={() => setBroken(!broken)}>
                {broken ? "Undo: remove Smith as a second manager" : "Try: make Smith a second manager of Research"}
              </button>
            </div>
            <p className={`min-h-12 rounded-[var(--radius-sm)] px-3 py-2 text-sm ${broken ? "bg-error-bg text-error" : "bg-card text-body"}`} aria-live="polite">
              {broken
                ? `Not allowed. Research would have two managers (${managerOf("Research")} and Smith), but the ratio is 1:1: a department has at most one manager. The DBMS would reject this.`
                : "Each diamond is one relationship instance (r1–r3). Every department is linked to a manager: total participation. Smith and Zelaya (dashed) manage nothing: EMPLOYEE's participation is partial. No employee or department appears in two instances: 1:1."}
            </p>
          </>
        )}
      </div>
    </SimFrame>
  );
}
