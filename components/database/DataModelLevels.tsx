"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

type Level = "conceptual" | "representational" | "physical";

const LEVELS: { id: Level; label: string; model: string; reader: string; explain: string }[] = [
  {
    id: "conceptual",
    label: "Conceptual (high-level)",
    model: "ER model",
    reader: "Read by users and database designers",
    explain:
      "Concepts close to how users see the data: an entity type STUDENT with attributes. Nothing here says how it is stored, so non-technical users can check it.",
  },
  {
    id: "representational",
    label: "Representational",
    model: "Relational model",
    reader: "Read by end users and programmers; implemented directly by the DBMS",
    explain:
      "The same data as a table: STUDENT is a relation and each student is a row. Users can still understand it, but the DBMS can implement it as it stands.",
  },
  {
    id: "physical",
    label: "Physical (low-level)",
    model: "Record formats and access paths",
    reader: "Read by computer specialists (DBA, DBMS developers)",
    explain:
      "How the rows are really stored: a fixed record format with byte offsets, records packed into disk blocks in Student_number order, and an index (an access path) for fast lookup.",
  },
];

const ROWS = [
  ["Brown", "8", "2", "CS"],
  ["Smith", "17", "1", "CS"],
  ["Ama", "21", "1", "MATH"],
];

const FIELDS: { name: string; bytes: string; w: number }[] = [
  { name: "Name", bytes: "0–29", w: 40 },
  { name: "Student_number", bytes: "30–33", w: 26 },
  { name: "Class", bytes: "34", w: 14 },
  { name: "Major", bytes: "35–38", w: 20 },
];

/**
 * One fact, "Smith is student 17, in class 1, majoring in CS", described at the three levels of
 * data model. Switching level shows what each kind of model looks like and who it is for; Smith's
 * record stays highlighted in every one.
 */
export default function DataModelLevels() {
  const root = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState<Level>("conceptual");
  const i = LEVELS.findIndex((l) => l.id === level);
  const L = LEVELS[i];

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(".dm-stage", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" });
      gsap.fromTo(".dm-smith", { autoAlpha: 0.25 }, { autoAlpha: 1, duration: 0.5, repeat: 1, yoyo: false, delay: 0.3, ease: "power1.inOut" });
    },
    { scope: root, dependencies: [level], revertOnUpdate: true }
  );

  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors";
  return (
    <SimFrame
      title="One student at three levels of data model"
      intro="The same fact about Smith, described by a conceptual, a representational and a physical data model. Move down the levels, from the user's view towards the disk."
    >
      <div ref={root} className="space-y-3">
        <ol className="flex flex-wrap gap-2" aria-label="Data model level">
          {LEVELS.map((l, k) => (
            <li key={l.id} className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={level === l.id}
                onClick={() => setLevel(l.id)}
                className={`${btn} ${level === l.id ? "border-accent bg-accent text-white" : "border-card-border bg-card text-heading hover:border-accent"}`}
              >
                {l.label}
              </button>
              {k < LEVELS.length - 1 && (
                <span aria-hidden="true" className="text-secondary">
                  →
                </span>
              )}
            </li>
          ))}
        </ol>

        <div className="dm-stage space-y-2 rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-secondary">
            {L.model} · {L.reader}
          </p>

          {level === "conceptual" && (
            <svg viewBox="0 0 520 200" className="mx-auto block h-auto w-full max-w-[520px]" role="img" aria-label="ER diagram: entity type STUDENT with attributes Name, Student_number (key), Class and Major">
              {[
                { x: 90, y: 48, t: "Name" },
                { x: 120, y: 160, t: "Student_number", key: true },
                { x: 400, y: 160, t: "Class" },
                { x: 430, y: 48, t: "Major" },
              ].map((a) => (
                <g key={a.t}>
                  <line x1={260} y1={100} x2={a.x} y2={a.y} stroke="var(--secondary)" strokeWidth={1.3} />
                  <ellipse cx={a.x} cy={a.y} rx={a.t.length * 4.6 + 20} ry={20} fill="var(--card)" stroke="var(--heading)" strokeWidth={1.3} />
                  <text x={a.x} y={a.y + 4.5} textAnchor="middle" fontSize={13} fill="var(--heading)">
                    {a.t}
                  </text>
                  {a.key && <line x1={a.x - a.t.length * 3.6} y1={a.y + 8} x2={a.x + a.t.length * 3.6} y2={a.y + 8} stroke="var(--heading)" strokeWidth={1.2} />}
                </g>
              ))}
              <rect x={200} y={78} width={120} height={44} fill="var(--card)" />
              <rect x={200} y={78} width={120} height={44} fill="var(--accent-bg)" stroke="var(--heading)" strokeWidth={1.5} />
              <text x={260} y={105} textAnchor="middle" fontSize={15} fontWeight={800} fill="var(--heading)">
                STUDENT
              </text>
            </svg>
          )}
          {level === "conceptual" && (
            <p className="text-sm text-body">
              One <strong className="text-heading">entity</strong> of this type is <span className="dm-smith rounded bg-[var(--highlight-bg)] px-1 font-medium text-heading">Smith (17, class 1, CS)</span>. The underlined attribute is the key.
            </p>
          )}

          {level === "representational" && (
            <div className="overflow-x-auto">
              <p className="mb-1 font-mono text-sm font-bold text-heading">STUDENT</p>
              <table className="w-full border-collapse text-left font-mono text-sm">
                <thead>
                  <tr className="text-heading">
                    {["Name", "Student_number", "Class", "Major"].map((h) => (
                      <th key={h} className={`border border-card-border bg-muted px-2 py-1 ${h === "Student_number" ? "underline" : ""}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((r) => (
                    <tr key={r[1]} className={r[0] === "Smith" ? "dm-smith bg-[var(--highlight-bg)] text-heading" : "text-body"}>
                      {r.map((c, k) => (
                        <td key={k} className="border border-card-border px-2 py-1">
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {level === "physical" && (
            <div className="space-y-3">
              <div>
                <p className="mb-1 text-sm font-semibold text-heading">Record format: 39 bytes per STUDENT record</p>
                <div className="flex overflow-hidden rounded border border-heading font-mono text-xs">
                  {FIELDS.map((f) => (
                    <div key={f.name} style={{ width: `${f.w}%` }} className="border-r border-heading px-1.5 py-1 last:border-r-0">
                      <div className="truncate font-semibold text-heading">{f.name}</div>
                      <div className="text-secondary">bytes {f.bytes}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 text-sm font-semibold text-heading">Disk block 0 of file STUDENT (4 KB, ordered by Student_number)</p>
                <div className="space-y-0.5 rounded border border-card-border bg-muted p-2 font-mono text-xs text-body">
                  {ROWS.map((r, k) => (
                    <div key={r[1]} className={r[0] === "Smith" ? "dm-smith rounded bg-[var(--highlight-bg)] px-1 text-heading" : "px-1"}>
                      @{String(k * 39).padStart(3, "0")}: {r[0].padEnd(30, "·").slice(0, 18)}… | {r[1].padStart(4, "0")} | {r[2]} | {r[3]}
                    </div>
                  ))}
                  <div className="px-1 text-secondary">@117: free space …</div>
                </div>
              </div>
              <p className="text-sm text-body">
                <strong className="text-heading">Access path:</strong> a B⁺-tree index on Student_number points to block 0, so finding student 17 doesn&apos;t
                mean reading every block.
              </p>
            </div>
          )}
        </div>

        <p className="min-h-12 rounded-[var(--radius-sm)] bg-card px-3 py-2 text-sm text-body" aria-live="polite">
          <strong className="text-heading">{L.label}.</strong> {L.explain}
        </p>
        <div className="flex gap-2">
          <button type="button" disabled={i === 0} onClick={() => setLevel(LEVELS[i - 1].id)} className={`${btn} border-card-border bg-card text-heading hover:border-accent disabled:opacity-40`}>
            ↑ Closer to the user
          </button>
          <button type="button" disabled={i === LEVELS.length - 1} onClick={() => setLevel(LEVELS[i + 1].id)} className={`${btn} border-card-border bg-card text-heading hover:border-accent disabled:opacity-40`}>
            ↓ Closer to the disk
          </button>
        </div>
      </div>
    </SimFrame>
  );
}
