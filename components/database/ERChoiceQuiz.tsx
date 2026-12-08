"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { fieldCorrect, type ERAssignment } from "@/lib/database/erAssignments";

/**
 * Turns an ER assignment into decisions you can check one at a time: pick the
 * owner and partial key of each weak entity, the ratio and participation of
 * each relationship, and the kind of each attribute.
 */
export default function ERChoiceQuiz({ assignment }: { assignment: ERAssignment }) {
  const root = useRef<HTMLDivElement>(null);
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const { contextSafe } = useGSAP({ scope: root });

  const groups = [...new Set(assignment.items.map((i) => i.group))];
  const done = assignment.items.filter((i) => checked[i.id]);
  const right = done.filter((i) => i.fields.every((f, k) => fieldCorrect(f, picks[i.id]?.[k])));

  const check = contextSafe((id: string) => {
    setChecked((c) => ({ ...c, [id]: true }));
    const item = assignment.items.find((i) => i.id === id)!;
    const ok = item.fields.every((f, k) => fieldCorrect(f, picks[id]?.[k]));
    if (prefersReducedMotion()) return;
    requestAnimationFrame(() => {
      const card = `[data-item="${id}"]`;
      if (ok) gsap.fromTo(card, { boxShadow: "0 0 0 0 var(--success)" }, { boxShadow: "0 0 0 3px var(--success)", yoyo: true, repeat: 1, duration: 0.25 });
      else gsap.fromTo(card, { x: -5 }, { x: 5, repeat: 5, yoyo: true, duration: 0.05, clearProps: "x" });
      gsap.from(`${card} .ec-expl`, { autoAlpha: 0, y: -6, duration: 0.3 });
    });
  });

  return (
    <div ref={root} className="space-y-5">
      <p className="font-mono text-sm text-heading" aria-live="polite">
        {right.length}/{done.length} checked correct · {assignment.items.length} decisions in all
      </p>
      {groups.map((g) => (
        <section key={g} className="space-y-3" aria-label={g}>
          <h3 className="text-lg font-semibold text-heading">{g}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {assignment.items
              .filter((i) => i.group === g)
              .map((item) => {
                const mine = picks[item.id] ?? [];
                const isChecked = checked[item.id];
                const allRight = item.fields.every((f, k) => fieldCorrect(f, mine[k]));
                return (
                  <div key={item.id} data-item={item.id} className="space-y-2 rounded-[var(--radius-md)] border border-card-border bg-card p-4">
                    <p className="font-mono text-sm font-bold text-heading">{item.prompt}</p>
                    <p className="text-sm italic text-secondary">“{item.requirement}”</p>
                    <div className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
                      {item.fields.map((f, k) => {
                        const ok = fieldCorrect(f, mine[k]);
                        return (
                          <label key={f.label} className="flex flex-col gap-1 text-xs font-medium text-secondary">
                            {f.label}
                            <select
                              value={mine[k] ?? ""}
                              onChange={(e) => {
                                const next = [...mine];
                                next[k] = e.target.value;
                                setPicks((p) => ({ ...p, [item.id]: next }));
                                setChecked((c) => ({ ...c, [item.id]: false }));
                              }}
                              className={`min-h-9 rounded-[var(--radius-sm)] border bg-card px-2 text-sm text-heading ${
                                isChecked ? (ok ? "border-success bg-success-bg" : "border-error bg-error-bg") : "border-card-border"
                              }`}
                            >
                              <option value="" disabled>
                                Choose…
                              </option>
                              {f.options.map((o) => (
                                <option key={o} value={o}>
                                  {o}
                                </option>
                              ))}
                            </select>
                          </label>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={item.fields.some((_, k) => !mine[k])}
                        onClick={() => check(item.id)}
                        className="min-h-8 rounded-[var(--radius-sm)] border border-accent px-3 text-xs font-semibold text-accent hover:bg-accent-bg disabled:opacity-40"
                      >
                        Check
                      </button>
                      {isChecked && <span className={`text-sm font-semibold ${allRight ? "text-success" : "text-error"}`}>{allRight ? "✓ Correct" : "✗ Not quite"}</span>}
                    </div>
                    {isChecked && (
                      <div className="ec-expl border-l-2 border-success pl-3 text-sm text-body">
                        <p className="font-medium text-heading">
                          Model answer:{" "}
                          {item.fields.map((f) => `${f.label.replace(/ \(.*\)/, "")}: ${f.answer}${f.accept?.length ? ` (or ${f.accept.join(", ")})` : ""}`).join(" · ")}
                        </p>
                        <p>{item.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
