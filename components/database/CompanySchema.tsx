"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

type Rel = { name: string; attrs: string[]; pk: string[] };
type FK = { id: string; from: [string, string]; to: [string, string]; note: string };

const RELATIONS: Rel[] = [
  { name: "EMPLOYEE", attrs: ["Fname", "Minit", "Lname", "Ssn", "Bdate", "Address", "Sex", "Salary", "Super_ssn", "Dno"], pk: ["Ssn"] },
  { name: "DEPARTMENT", attrs: ["Dname", "Dnumber", "Mgr_ssn", "Mgr_start_date"], pk: ["Dnumber"] },
  { name: "DEPT_LOCATIONS", attrs: ["Dnumber", "Dlocation"], pk: ["Dnumber", "Dlocation"] },
  { name: "PROJECT", attrs: ["Pname", "Pnumber", "Plocation", "Dnum"], pk: ["Pnumber"] },
  { name: "WORKS_ON", attrs: ["Essn", "Pno", "Hours"], pk: ["Essn", "Pno"] },
  { name: "DEPENDENT", attrs: ["Essn", "Dependent_name", "Sex", "Bdate", "Relationship"], pk: ["Essn", "Dependent_name"] },
];

const FKS: FK[] = [
  { id: "super", from: ["EMPLOYEE", "Super_ssn"], to: ["EMPLOYEE", "Ssn"], note: "An employee's supervisor is another employee: a foreign key can reference its own relation." },
  { id: "dno", from: ["EMPLOYEE", "Dno"], to: ["DEPARTMENT", "Dnumber"], note: "The department an employee works for (WORKS_FOR)." },
  { id: "mgr", from: ["DEPARTMENT", "Mgr_ssn"], to: ["EMPLOYEE", "Ssn"], note: "The employee who manages the department (MANAGES)." },
  { id: "loc", from: ["DEPT_LOCATIONS", "Dnumber"], to: ["DEPARTMENT", "Dnumber"], note: "Each location row belongs to an existing department. It is also part of the primary key." },
  { id: "dnum", from: ["PROJECT", "Dnum"], to: ["DEPARTMENT", "Dnumber"], note: "The department that controls the project (CONTROLS)." },
  { id: "essn", from: ["WORKS_ON", "Essn"], to: ["EMPLOYEE", "Ssn"], note: "Who works on the project. Part of WORKS_ON's composite primary key." },
  { id: "pno", from: ["WORKS_ON", "Pno"], to: ["PROJECT", "Pnumber"], note: "Which project. Part of WORKS_ON's composite primary key." },
  { id: "dep", from: ["DEPENDENT", "Essn"], to: ["EMPLOYEE", "Ssn"], note: "Whose dependant this is. DEPENDENT was a weak entity, so its key includes its owner's key." },
];

const cellId = (r: string, a: string) => `${r}.${a}`;

/**
 * The COMPANY relational schema drawn like the textbook figure: each relation is a row of
 * attribute cells with the primary key underlined. Clicking a foreign key draws an arrow to the
 * primary key it references; clicking a relation name shows every reference into and out of it.
 */
export default function CompanySchema() {
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [fk, setFk] = useState<string | null>("dno");
  const [rel, setRel] = useState<string | null>(null);
  const [lines, setLines] = useState<{ id: string; d: string }[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const shown = fk ? FKS.filter((f) => f.id === fk) : rel ? FKS.filter((f) => f.from[0] === rel || f.to[0] === rel) : [];
  const fromCells = new Set(shown.map((f) => cellId(...f.from)));
  const toCells = new Set(shown.map((f) => cellId(...f.to)));
  const isFk = (r: string, a: string) => FKS.some((f) => f.from[0] === r && f.from[1] === a);
  const shownKey = shown.map((f) => f.id).join();

  // Measure the cells and draw an arrow along the right-hand side from each FK to its PK.
  const measure = useCallback(() => {
    const c = box.current;
    if (!c) return;
    const base = c.getBoundingClientRect();
    setSize({ w: c.clientWidth, h: c.clientHeight });
    const ox = -base.left,
      oy = -base.top;
    const gutter = c.clientWidth - 14;
    const at = (id: string) => c.querySelector(`[data-cell="${id}"]`)?.getBoundingClientRect();
    setLines(
      FKS.filter((f) => shownKey.split(",").includes(f.id)).map((f, k) => {
        const a = at(cellId(...f.from)),
          b = at(cellId(...f.to));
        if (!a || !b) return { id: f.id, d: "" };
        const ax = a.left + ox + a.width / 2,
          ay = a.bottom + oy,
          bx = b.left + ox + b.width / 2,
          by = b.bottom + oy;
        // Out of the bottom of the FK cell into the gap below its row, then along the gaps and the
        // right-hand gutter, and up into the bottom of the primary-key cell.
        const lane = 7 + k * 4;
        const rowEnd = (name: string) => (c.querySelector(`[data-rel="${name}"]`)?.getBoundingClientRect().bottom ?? 0) + oy;
        const la = rowEnd(f.from[0]) + lane,
          lb = rowEnd(f.to[0]) + lane;
        if (f.from[0] === f.to[0]) return { id: f.id, d: `M${ax},${ay} V${la} H${bx} V${by + 3}` };
        const gx = gutter - k * 6;
        return { id: f.id, d: `M${ax},${ay} V${la} H${gx} V${lb} H${bx} V${by + 3}` };
      })
    );
  }, [shownKey]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [measure]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(".cs-arrow", { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.7, ease: "power2.inOut", stagger: 0.1 });
    },
    { scope: root, dependencies: [lines], revertOnUpdate: true }
  );

  const pickRel = (r: string) => {
    setFk(null);
    setRel(rel === r ? null : r);
  };
  const pickFk = (id: string) => {
    setRel(null);
    setFk(fk === id ? null : id);
  };

  const f = fk ? FKS.find((x) => x.id === fk)! : null;
  const into = rel ? FKS.filter((x) => x.to[0] === rel && x.from[0] !== rel) : [];
  const outOf = rel ? FKS.filter((x) => x.from[0] === rel) : [];

  return (
    <SimFrame
      title="The COMPANY relational schema"
      intro="Six relation schemas; underlined attributes form each primary key. Click a foreign key (dotted) to see what it references, or a relation's name to see all its links."
    >
      <div ref={root} className="space-y-3">
        <div ref={box} className="relative space-y-5 overflow-hidden rounded-[var(--radius-sm)] border border-card-border bg-card p-3 pb-5 pr-8">
          {RELATIONS.map((r) => (
            <div key={r.name} className="relative z-[1]">
              <button
                type="button"
                onClick={() => pickRel(r.name)}
                aria-pressed={rel === r.name}
                className={`mb-1 rounded px-1 font-mono text-xs font-bold tracking-wide transition-colors ${rel === r.name ? "bg-accent text-white" : "text-heading hover:text-accent"}`}
              >
                {r.name}
              </button>
              <div data-rel={r.name} className="flex flex-wrap gap-y-1">
                {r.attrs.map((a) => {
                  const id = cellId(r.name, a);
                  const pk = r.pk.includes(a);
                  const isF = isFk(r.name, a);
                  const tone = fromCells.has(id)
                    ? "bg-[var(--highlight-bg)] text-heading ring-2 ring-inset ring-[var(--highlight)]"
                    : toCells.has(id)
                      ? "bg-accent-bg text-heading ring-2 ring-inset ring-accent"
                      : "bg-card text-body";
                  const cls = `-ml-px border border-heading/60 px-2 py-1 font-mono text-xs first:ml-0 ${pk ? "underline underline-offset-2" : ""} ${tone}`;
                  if (!isF)
                    return (
                      <span key={a} data-cell={id} className={cls}>
                        {a}
                      </span>
                    );
                  const fid = FKS.find((x) => x.from[0] === r.name && x.from[1] === a)!.id;
                  return (
                    <button
                      key={a}
                      type="button"
                      data-cell={id}
                      aria-pressed={fk === fid}
                      title={`Foreign key ${r.name}.${a}`}
                      onClick={() => pickFk(fid)}
                      className={`${cls} cursor-pointer decoration-dotted hover:bg-[var(--highlight-bg)] ${pk ? "" : "underline decoration-dotted underline-offset-4"}`}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <svg className="pointer-events-none absolute left-0 top-0 z-[2]" width={size.w} height={size.h} aria-hidden="true">
            <defs>
              <marker id="cs-arrowhead" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
              </marker>
            </defs>
            {lines.map((l) => (l.d ? <path key={l.id} className="cs-arrow" d={l.d} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" markerEnd="url(#cs-arrowhead)" /> : null))}
          </svg>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Foreign keys">
          {FKS.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={fk === x.id}
              onClick={() => pickFk(x.id)}
              className={`min-h-8 rounded-full border px-2.5 font-mono text-[11px] transition-colors ${fk === x.id ? "border-accent bg-accent text-white" : "border-card-border bg-card text-body hover:border-accent"}`}
            >
              {x.from[0]}.{x.from[1]} → {x.to[0]}.{x.to[1]}
            </button>
          ))}
        </div>

        <p className="min-h-12 rounded-[var(--radius-sm)] bg-card px-3 py-2 text-sm text-body" aria-live="polite">
          {f ? (
            <>
              <strong className="font-mono text-heading">
                {f.from[0]}.{f.from[1]} → {f.to[0]}.{f.to[1]}
              </strong>
              . {f.note} Every value of {f.from[1]} must match an existing {f.to[1]}, or be NULL (referential integrity).
            </>
          ) : rel ? (
            <>
              <strong className="font-mono text-heading">{rel}</strong> references{" "}
              {outOf.length ? outOf.map((x) => `${x.to[0]} (via ${x.from[1]})`).join(", ") : "no other relation"}; it is referenced by{" "}
              {into.length ? into.map((x) => `${x.from[0]}.${x.from[1]}`).join(", ") : "nothing"}.
            </>
          ) : (
            "Pick a foreign key or a relation."
          )}
        </p>
      </div>
    </SimFrame>
  );
}
