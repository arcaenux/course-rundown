"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import SimFrame from "@/components/sim/SimFrame";
import {
  START_DEPARTMENTS,
  START_EMPLOYEES,
  VIOLATION_TITLES,
  checkInsert,
  deleteDepartment,
  type Employee,
  type OnDelete,
  type Violation,
} from "@/lib/database/constraints";

type Draft = { ssn: string; name: string; salary: string; dno: string };

const PRESETS: { label: string; draft: Draft }[] = [
  { label: "A valid new employee", draft: { ssn: "453453453", name: "Joyce English", salary: "25000", dno: "5" } },
  { label: "Repeat John Smith's Ssn", draft: { ssn: "123456789", name: "Ama Mensah", salary: "28000", dno: "4" } },
  { label: "Leave Ssn empty (NULL)", draft: { ssn: "", name: "Kofi Boateng", salary: "31000", dno: "1" } },
  { label: "Department 7 (doesn't exist)", draft: { ssn: "987987987", name: "Esi Owusu", salary: "26000", dno: "7" } },
  { label: "Salary = 'high'", draft: { ssn: "666884444", name: "Yaw Asante", salary: "high", dno: "5" } },
];

type Outcome = { ok: boolean; title: string; message: string };

/**
 * Try inserts and deletes on a small EMPLOYEE / DEPARTMENT database and see
 * which relational constraint (domain, key, entity integrity, referential
 * integrity) stops each one. Rows slide in when accepted, the offending cell
 * shakes when rejected, and a department delete follows RESTRICT, CASCADE or SET NULL.
 */
export default function ConstraintLab() {
  const root = useRef<HTMLDivElement>(null);
  const [emps, setEmps] = useState<Employee[]>(START_EMPLOYEES);
  const [depts, setDepts] = useState(START_DEPARTMENTS);
  const [draft, setDraft] = useState<Draft>(PRESETS[0].draft);
  const [bad, setBad] = useState<Violation | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [onDelete, setOnDelete] = useState<OnDelete>("restrict");
  const [flash, setFlash] = useState<string[]>([]);
  const { contextSafe } = useGSAP({ scope: root });

  const reduce = () => prefersReducedMotion();

  const insert = contextSafe(() => {
    const emp: Employee = {
      ssn: draft.ssn.trim() === "" ? null : draft.ssn.trim(),
      name: draft.name.trim(),
      salary: draft.salary.trim(),
      dno: draft.dno.trim() === "" ? null : Number(draft.dno),
    };
    const v = checkInsert(emp, emps, depts);
    setBad(v);
    if (v) {
      setOutcome({ ok: false, title: `Rejected: ${VIOLATION_TITLES[v.kind]}`, message: v.message });
      if (!reduce()) {
        gsap.fromTo(".cl-draft", { x: -6 }, { x: 6, repeat: 5, yoyo: true, duration: 0.06, clearProps: "x" });
        if (v.kind === "referential") gsap.fromTo(".cl-dept-table", { boxShadow: "0 0 0 0 var(--error)" }, { boxShadow: "0 0 0 4px var(--error)", yoyo: true, repeat: 3, duration: 0.25 });
        if (v.kind === "key") gsap.fromTo(`[data-ssn="${emp.ssn}"]`, { backgroundColor: "var(--error-bg)" }, { backgroundColor: "transparent", duration: 1.4, delay: 0.2 });
      }
      return;
    }
    setEmps((e) => [...e, emp]);
    setOutcome({ ok: true, title: "Inserted", message: "Every constraint holds: the domain values are valid, the key is unique and not NULL, and Dno matches a real department." });
    setFlash([emp.ssn!]);
    requestAnimationFrame(() => {
      if (!reduce()) gsap.fromTo(`[data-ssn="${emp.ssn}"]`, { autoAlpha: 0, x: -24, backgroundColor: "var(--success-bg)" }, { autoAlpha: 1, x: 0, duration: 0.5, ease: "back.out(1.6)" });
    });
  });

  const del = contextSafe((dnumber: number) => {
    setBad(null);
    const r = deleteDepartment(dnumber, onDelete, emps, depts);
    if (!r.ok) {
      setOutcome({ ok: false, title: "Rejected: Referential integrity constraint", message: r.message });
      if (!reduce()) {
        gsap.fromTo(`[data-dept="${dnumber}"]`, { x: -6 }, { x: 6, repeat: 5, yoyo: true, duration: 0.06, clearProps: "x" });
        r.referencing.forEach((s) => gsap.fromTo(`[data-ssn="${s}"]`, { backgroundColor: "var(--warning-bg)" }, { backgroundColor: "transparent", duration: 1.6 }));
      }
      return;
    }
    const finish = () => {
      setEmps(r.employees);
      setDepts(r.departments);
      setOutcome({ ok: true, title: "Deleted", message: r.message });
      setFlash(onDelete === "set-null" ? r.affected : []);
    };
    if (reduce()) return finish();
    const t = gsap.timeline({ onComplete: finish });
    t.to(`[data-dept="${dnumber}"]`, { autoAlpha: 0, x: 30, duration: 0.4 });
    if (onDelete === "cascade") r.affected.forEach((s) => t.to(`[data-ssn="${s}"]`, { autoAlpha: 0, x: 30, duration: 0.35 }, "<0.1"));
    if (onDelete === "set-null") r.affected.forEach((s) => t.to(`[data-ssn="${s}"] .cl-dno`, { color: "var(--warning)", scale: 1.3, duration: 0.2, yoyo: true, repeat: 1 }, "<"));
  });

  const reset = () => {
    gsap.set(root.current?.querySelectorAll("[data-ssn],[data-dept]") ?? [], { clearProps: "all" });
    setEmps(START_EMPLOYEES);
    setDepts(START_DEPARTMENTS);
    setBad(null);
    setOutcome(null);
    setFlash([]);
  };

  const cell = "px-2 py-1.5 text-left";
  const input = (field: keyof Draft, label: string, w: string) => (
    <label className="flex flex-col gap-0.5 text-xs font-medium text-secondary">
      {label}
      <input
        value={draft[field]}
        onChange={(e) => setDraft((d) => ({ ...d, [field]: e.target.value }))}
        className={`${w} rounded-[var(--radius-sm)] border bg-card px-2 py-1.5 font-mono text-sm text-heading ${
          bad && bad.field === field ? "border-error ring-2 ring-error/30" : "border-card-border"
        }`}
        aria-invalid={bad?.field === field}
      />
    </label>
  );

  return (
    <SimFrame
      title="Constraint lab: EMPLOYEE and DEPARTMENT"
      intro="Pick a ready-made insert or type your own, then press Insert. Try deleting a department under each ON DELETE rule."
      footnote="Ssn is EMPLOYEE's primary key. Dno is a foreign key that references DEPARTMENT(Dnumber)."
    >
      <div ref={root} className="space-y-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
          <div className="overflow-x-auto rounded-[var(--radius-sm)] border border-card-border bg-card">
            <p className="border-b border-card-border px-2 py-1.5 font-mono text-xs font-bold text-heading">EMPLOYEE</p>
            <table className="w-full text-sm">
              <thead className="text-xs text-secondary">
                <tr>
                  <th className={`${cell} underline`}>Ssn</th>
                  <th className={cell}>Name</th>
                  <th className={cell}>Salary</th>
                  <th className={cell}>Dno →</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[0.82rem] text-body">
                {emps.map((e) => (
                  <tr key={e.ssn ?? e.name} data-ssn={e.ssn ?? ""} className="border-t border-card-border">
                    <td className={cell}>{e.ssn}</td>
                    <td className={`${cell} font-sans`}>{e.name}</td>
                    <td className={cell}>{e.salary}</td>
                    <td className={`${cell} cl-dno ${e.dno === null ? "italic text-warning" : ""} ${flash.includes(e.ssn ?? "") && e.dno === null ? "font-bold" : ""}`}>
                      {e.dno ?? "NULL"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="cl-dept-table overflow-hidden rounded-[var(--radius-sm)] border border-card-border bg-card">
            <p className="border-b border-card-border px-2 py-1.5 font-mono text-xs font-bold text-heading">DEPARTMENT</p>
            <table className="w-full text-sm">
              <thead className="text-xs text-secondary">
                <tr>
                  <th className={`${cell} underline`}>Dnumber</th>
                  <th className={cell}>Dname</th>
                  <th className={cell}>
                    <span className="sr-only">Delete</span>
                  </th>
                </tr>
              </thead>
              <tbody className="text-[0.82rem] text-body">
                {depts.map((d) => (
                  <tr key={d.dnumber} data-dept={d.dnumber} className="border-t border-card-border">
                    <td className={`${cell} font-mono`}>{d.dnumber}</td>
                    <td className={cell}>{d.dname}</td>
                    <td className="px-1">
                      <button
                        type="button"
                        onClick={() => del(d.dnumber)}
                        className="min-h-8 rounded-[var(--radius-sm)] px-2 text-xs font-medium text-error hover:bg-error-bg"
                        aria-label={`Delete department ${d.dnumber}`}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <fieldset className="border-t border-card-border px-2 py-2">
              <legend className="sr-only">On delete</legend>
              <p className="mb-1 text-xs font-medium text-secondary">ON DELETE</p>
              <div className="flex flex-wrap gap-1">
                {(["restrict", "cascade", "set-null"] as OnDelete[]).map((m) => (
                  <label
                    key={m}
                    className={`cursor-pointer rounded-full border px-2 py-0.5 font-mono text-xs ${onDelete === m ? "border-accent bg-accent-bg text-accent" : "border-card-border text-body"}`}
                  >
                    <input type="radio" name="ondelete" className="sr-only" checked={onDelete === m} onChange={() => setOnDelete(m)} />
                    {m.toUpperCase().replace("-", " ")}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </div>

        <div className="space-y-2 rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setDraft(p.draft);
                  setBad(null);
                }}
                className="min-h-8 rounded-full border border-card-border px-2.5 text-xs font-medium text-body hover:border-accent hover:text-accent"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="cl-draft flex flex-wrap items-end gap-2">
            <span className="pb-2 font-mono text-xs font-bold text-secondary">INSERT INTO EMPLOYEE VALUES (</span>
            {input("ssn", "Ssn", "w-32")}
            {input("name", "Name", "w-36")}
            {input("salary", "Salary", "w-24")}
            {input("dno", "Dno", "w-14")}
            <span className="pb-2 font-mono text-xs font-bold text-secondary">)</span>
            <button type="button" onClick={insert} className="min-h-9 rounded-[var(--radius-sm)] bg-accent px-4 text-sm font-semibold text-white hover:opacity-90">
              Insert
            </button>
            <button type="button" onClick={reset} className="min-h-9 rounded-[var(--radius-sm)] border border-card-border px-3 text-sm font-medium text-heading hover:border-accent">
              ↻ Reset
            </button>
          </div>
        </div>

        <div
          className={`min-h-14 rounded-[var(--radius-sm)] border-l-4 px-3 py-2 text-sm ${
            outcome ? (outcome.ok ? "border-success bg-success-bg" : "border-error bg-error-bg") : "border-card-border bg-card"
          }`}
          aria-live="polite"
        >
          {outcome ? (
            <>
              <strong className={outcome.ok ? "text-success" : "text-error"}>{outcome.title}.</strong> <span className="text-body">{outcome.message}</span>
            </>
          ) : (
            <span className="text-secondary">The result of each operation appears here.</span>
          )}
        </div>
      </div>
    </SimFrame>
  );
}
