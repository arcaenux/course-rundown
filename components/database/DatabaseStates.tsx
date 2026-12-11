"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";

type Row = { name: string; num: number; cls: number; major: string };
type Snapshot = { label: string; kind: "empty" | "initial" | "current"; rows: Row[] };

const LOAD: Row[] = [
  { name: "Smith", num: 17, cls: 1, major: "CS" },
  { name: "Brown", num: 8, cls: 2, major: "CS" },
];
const NEW_STUDENTS: Row[] = [
  { name: "Ama", num: 21, cls: 1, major: "MATH" },
  { name: "Kofi", num: 25, cls: 3, major: "PHYS" },
  { name: "Esi", num: 30, cls: 2, major: "CS" },
];

/**
 * A STUDENT table going through its database states. The schema (intension) is defined once; every
 * load, insert, update or delete makes a new state (extension). An insert that breaks a constraint
 * is refused, so the database never reaches an invalid state.
 */
export default function DatabaseStates() {
  const root = useRef<HTMLDivElement>(null);
  const [defined, setDefined] = useState(false);
  const [states, setStates] = useState<Snapshot[]>([]);
  const [message, setMessage] = useState("Nothing exists yet. Start by defining the schema.");
  const [flash, setFlash] = useState<{ key: string; tone: "ok" | "bad" } | null>(null);
  const [tick, setTick] = useState(0);

  const current = states[states.length - 1];
  const rows = current?.rows ?? [];
  const loaded = states.some((s) => s.kind === "initial");

  useGSAP(
    () => {
      if (!flash || prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      if (flash.tone === "ok") gsap.fromTo(q(`[data-row="${flash.key}"]`), { autoAlpha: 0, x: -12 }, { autoAlpha: 1, x: 0, duration: 0.4 });
      else gsap.fromTo(q(".st-table"), { x: -6 }, { x: 6, repeat: 5, yoyo: true, duration: 0.06, clearProps: "x" });
      gsap.fromTo(q(".st-badge"), { scale: 0.85 }, { scale: 1, duration: 0.35, ease: "back.out(2)" });
    },
    { scope: root, dependencies: [tick], revertOnUpdate: true }
  );

  const push = (next: Row[], text: string, key: string) => {
    const kind = states.length === 1 ? "initial" : "current";
    const n = states.filter((s) => s.kind === "current").length + 1;
    setStates([...states, { label: kind === "initial" ? "Initial" : `Current #${n}`, kind, rows: next }]);
    setMessage(text);
    setFlash({ key, tone: "ok" });
    setTick((t) => t + 1);
  };

  const define = () => {
    setDefined(true);
    setStates([{ label: "Empty", kind: "empty", rows: [] }]);
    setMessage("The schema is stored in the catalog. The database is in its empty state: a description, but no data.");
    setTick((t) => t + 1);
  };
  const load = () => push(LOAD, "The first data is loaded. This is the initial state.", "8");
  const insert = () => {
    const r = NEW_STUDENTS.find((s) => !rows.some((x) => x.num === s.num));
    if (!r) return setMessage("All the sample students are in already. Try an update or a delete.");
    push([...rows, r], `Inserted ${r.name}. Every change produces a new current state; the schema stayed the same.`, String(r.num));
  };
  const update = () => {
    const smith = rows.find((r) => r.name === "Smith");
    if (!smith) return setMessage("Smith has been deleted, so there is nothing to update.");
    if (smith.cls >= 5) return setMessage("Smith is already in class 5, the highest the constraint allows.");
    push(
      rows.map((r) => (r.name === "Smith" ? { ...r, cls: r.cls + 1 } : r)),
      `Smith moved to class ${smith.cls + 1}. An update is also a new state.`,
      "17"
    );
  };
  const remove = () => {
    const last = rows[rows.length - 1];
    if (!last) return setMessage("There are no rows left to delete.");
    push(rows.slice(0, -1), `Deleted ${last.name}. The state changes; the schema does not.`, "none");
  };
  const invalid = () => {
    setMessage(
      "Refused: ('Yaw', 40, 9, 'CS') puts Class = 9, but the schema allows only 1–5. The DBMS checks the constraints stored in the catalog and keeps every state valid, so the state did not change."
    );
    setFlash({ key: "x", tone: "bad" });
    setTick((t) => t + 1);
  };
  const reset = () => {
    setDefined(false);
    setStates([]);
    setFlash(null);
    setMessage("Nothing exists yet. Start by defining the schema.");
  };

  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";
  const primary = `${btn} border-accent bg-accent text-white hover:opacity-90`;
  const plain = `${btn} border-card-border bg-card text-heading hover:border-accent`;
  const badgeTone = current?.kind === "empty" ? "bg-muted text-heading" : current?.kind === "initial" ? "bg-accent text-white" : "bg-success text-white";

  return (
    <SimFrame
      title="From empty to current: database states"
      intro="Define the schema, load data, then change it. Watch which part stays fixed (the schema, or intension) and which part changes (the state, or extension)."
    >
      <div ref={root} className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={defined ? plain : primary} onClick={define} disabled={defined}>
            1. Define the schema
          </button>
          <button type="button" className={defined && !loaded ? primary : plain} onClick={load} disabled={!defined || loaded}>
            2. Load the first data
          </button>
          <button type="button" className={plain} onClick={insert} disabled={!loaded}>
            Insert a student
          </button>
          <button type="button" className={plain} onClick={update} disabled={!loaded}>
            Update Smith&apos;s class
          </button>
          <button type="button" className={plain} onClick={remove} disabled={!loaded}>
            Delete a student
          </button>
          <button type="button" className={`${btn} border-error text-error hover:bg-error-bg`} onClick={invalid} disabled={!loaded}>
            Insert an invalid row (Class 9)
          </button>
          <button type="button" className={`${btn} ml-auto border-card-border text-secondary hover:border-accent`} onClick={reset}>
            ↻ Start over
          </button>
        </div>

        <div className="st-table space-y-2 rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Schema (intension) · stored in the catalog</p>
            {current && <span className={`st-badge rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeTone}`}>{current.label} state</span>}
          </div>
          {defined ? (
            <p className="rounded border border-accent bg-accent-bg/50 px-2 py-1 font-mono text-xs text-heading">
              STUDENT(Name string, <u>Student_number</u> integer unique, Class integer 1–5, Major 4 chars)
            </p>
          ) : (
            <p className="rounded border border-dashed border-card-border px-2 py-1 text-xs text-secondary">No schema defined.</p>
          )}
          <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-secondary">State (extension) · the data right now</p>
          <table className="w-full border-collapse text-left font-mono text-sm">
            <thead>
              <tr className="text-heading">
                {["Name", "Student_number", "Class", "Major"].map((h) => (
                  <th key={h} className="border border-card-border bg-muted px-2 py-1 text-xs">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.num} data-row={r.num} className="text-body">
                  <td className="border border-card-border px-2 py-1">{r.name}</td>
                  <td className="border border-card-border px-2 py-1">{r.num}</td>
                  <td className="border border-card-border px-2 py-1">{r.cls}</td>
                  <td className="border border-card-border px-2 py-1">{r.major}</td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={4} className="border border-card-border px-2 py-2 text-center text-xs text-secondary">
                    {defined ? "no rows: the empty state" : "no table yet"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {states.length > 0 && (
          <ol className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="States so far">
            {states.map((s, k) => (
              <li key={k} className="flex items-center gap-1.5">
                <span className={`rounded-full border px-2 py-0.5 ${k === states.length - 1 ? "border-accent bg-accent-bg font-semibold text-heading" : "border-card-border text-secondary"}`}>
                  {s.label} ({s.rows.length} row{s.rows.length === 1 ? "" : "s"})
                </span>
                {k < states.length - 1 && <span aria-hidden="true">→</span>}
              </li>
            ))}
          </ol>
        )}

        <p className={`min-h-12 rounded-[var(--radius-sm)] px-3 py-2 text-sm ${flash?.tone === "bad" && message.startsWith("Refused") ? "bg-error-bg text-error" : "bg-card text-body"}`} aria-live="polite">
          {message}
        </p>
      </div>
    </SimFrame>
  );
}
