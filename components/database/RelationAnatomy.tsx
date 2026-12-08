"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

const COLS = ["Name", "Ssn", "Home_phone", "Address", "Office_phone", "Age", "Gpa"];
const ROWS: (string | null)[][] = [
  ["Benjamin Bayer", "305-61-2435", "(817)373-1616", "2918 Bluebonnet Lane", null, "19", "3.21"],
  ["Chung-cha Kim", "381-62-1245", "(817)375-4409", "125 Kirby Road", null, "18", "2.89"],
  ["Dick Davidson", "422-11-2320", null, "3452 Elgin Road", "(817)749-1253", "25", "3.53"],
  ["Rohan Panchal", "489-22-1100", "(817)376-9821", "265 Lark Lane", "(817)749-6492", "28", "3.93"],
  ["Barbara Benson", "533-69-1238", "(817)839-8461", "7384 Fontana Lane", null, "19", "3.25"],
];

type Part = { id: string; formal: string; informal: string; text: string; target: string };
const PARTS: Part[] = [
  { id: "name", formal: "Relation name", informal: "Table name", text: "STUDENT is the name of the relation.", target: "[data-p=name]" },
  {
    id: "schema",
    formal: "Relation schema",
    informal: "Table definition",
    text: "STUDENT(Name, Ssn, Home_phone, Address, Office_phone, Age, Gpa): the name plus its list of attributes. It describes the relation; it rarely changes.",
    target: "[data-p=name], [data-p=head]",
  },
  { id: "attr", formal: "Attribute", informal: "Column", text: "Each attribute names the role a domain plays in the relation. This one is Address.", target: "[data-c='3']" },
  {
    id: "domain",
    formal: "Domain",
    informal: "Allowed column values",
    text: "dom(Age) is the set of values Age may take, say whole numbers from 15 to 80. Every Age value in the table must come from it (atomic values only).",
    target: "[data-c='5']",
  },
  {
    id: "tuple",
    formal: "Tuple",
    informal: "Row",
    text: "t = <'Dick Davidson', '422-11-2320', NULL, '3452 Elgin Road', '(817)749-1253', 25, 3.53>. It is a 7-tuple: one value for each attribute.",
    target: "[data-r='2']",
  },
  { id: "degree", formal: "Degree (arity)", informal: "Number of columns", text: "STUDENT has 7 attributes, so its degree is 7.", target: "[data-p=head]" },
  {
    id: "state",
    formal: "Relation state r(R)",
    informal: "The rows right now",
    text: "The current set of tuples: 5 here (its cardinality). It is a subset of dom(Name) × dom(Ssn) × … × dom(Gpa), and it changes every time a row is inserted, deleted or updated.",
    target: "[data-p=body]",
  },
  { id: "key", formal: "Key", informal: "Unique identifier", text: "Ssn is a key: no two students may share a value, so it identifies each tuple. It is underlined.", target: "[data-c='1']" },
  {
    id: "null",
    formal: "NULL value",
    informal: "Empty cell",
    text: "NULL means the value is unknown or does not apply. Benjamin Bayer has no office phone.",
    target: "[data-cell='0-4']",
  },
];

/**
 * The parts of a relation, pointed at on Elmasri's STUDENT table. A single
 * highlight frame glides (with GSAP) to the relation name, an attribute, a
 * tuple, the domain, the state and so on, with the formal and informal names.
 */
export default function RelationAnatomy() {
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [part, setPart] = useState<Part>(PARTS[0]);
  const [formal, setFormal] = useState(true);

  useLayoutEffect(() => {
    const box = wrap.current, f = frame.current;
    if (!box || !f) return;
    const place = (animate: boolean) => {
      const els = Array.from(box.querySelectorAll<HTMLElement>(part.target));
      if (!els.length) return;
      const base = box.getBoundingClientRect();
      const r = els.map((e) => e.getBoundingClientRect());
      const left = Math.min(...r.map((x) => x.left)) - base.left + box.scrollLeft;
      const top = Math.min(...r.map((x) => x.top)) - base.top;
      const right = Math.max(...r.map((x) => x.right)) - base.left + box.scrollLeft;
      const bottom = Math.max(...r.map((x) => x.bottom)) - base.top;
      const to = { x: left - 3, y: top - 3, width: right - left + 6, height: bottom - top + 6, autoAlpha: 1 };
      if (animate && !prefersReducedMotion()) gsap.to(f, { ...to, duration: 0.5, ease: "power3.inOut" });
      else gsap.set(f, to);
    };
    place(true);
    const ro = new ResizeObserver(() => place(false));
    ro.observe(box);
    return () => ro.disconnect();
  }, [part]);

  return (
    <SimFrame title="Anatomy of a relation" intro="Pick a term to see which part of the STUDENT relation it names. Switch between the formal and the informal (table) words.">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Relational terms">
          {PARTS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={part.id === p.id}
              onClick={() => setPart(p)}
              className={`min-h-8 rounded-full border px-2.5 text-xs font-medium transition-colors ${
                part.id === p.id ? "border-accent bg-accent text-white" : "border-card-border bg-card text-body hover:border-accent"
              }`}
            >
              {formal ? p.formal : p.informal}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFormal((f) => !f)}
            className="ml-auto min-h-8 rounded-full border border-dashed border-accent px-2.5 text-xs font-semibold text-accent"
          >
            Show {formal ? "informal" : "formal"} terms
          </button>
        </div>

        <div ref={wrap} className="relative overflow-x-auto rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
          <div
            ref={frame}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-10 rounded-[8px] border-[2.5px] border-highlight bg-highlight/10 shadow-[0_0_0_4px_rgb(246_195_67/0.25)]"
            style={{ visibility: "hidden" }}
          />
          <p data-p="name" className="mb-2 inline-block font-mono text-sm font-bold text-heading">
            STUDENT
          </p>
          <table className="min-w-[46rem] text-left text-[0.8rem]">
            <thead data-p="head">
              <tr>
                {COLS.map((c, i) => (
                  <th key={c} data-c={i} className={`border-b-2 border-card-border px-2 py-1.5 font-mono font-semibold text-heading ${c === "Ssn" ? "underline" : ""}`}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody data-p="body">
              {ROWS.map((row, r) => (
                <tr key={r} data-r={r} className="border-b border-card-border last:border-0">
                  {row.map((v, c) => (
                    <td key={c} data-c={c} data-cell={`${r}-${c}`} className={`px-2 py-1.5 ${v === null ? "italic text-secondary" : "text-body"}`}>
                      {v ?? "NULL"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="min-h-12 rounded-[var(--radius-sm)] bg-card px-3 py-2 text-sm text-body" aria-live="polite">
          <strong className="text-heading">
            {part.formal}
            <span className="font-normal text-secondary"> (informally: {part.informal.toLowerCase()})</span>.
          </strong>{" "}
          {part.text}
        </p>
      </div>
    </SimFrame>
  );
}
