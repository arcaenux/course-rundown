"use client";

import { useMemo, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { DATABASE_MIDSEM_TOPIC_LABELS, isBlankCorrect, type DatabaseMidsemTopic, type FillBlankQuestion } from "@/lib/database/midsemQuestions";

type State = { value: string; checked: boolean; revealed: boolean };

/**
 * A fill-in-the-blank practice room. Type into the gap, press Enter or Check,
 * and the gap turns green (with a little pop) or shakes red; the explanation
 * then opens. Answers are forgiving about case, spaces and hyphens.
 */
export default function FillBlankRoom({ bank }: { bank: FillBlankQuestion[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [topic, setTopic] = useState<DatabaseMidsemTopic | "all">("all");
  const [state, setState] = useState<Record<string, State>>({});
  const { contextSafe } = useGSAP({ scope: root });

  const shown = useMemo(() => (topic === "all" ? bank : bank.filter((q) => q.topic === topic)), [bank, topic]);
  const get = (id: string): State => state[id] ?? { value: "", checked: false, revealed: false };
  const set = (id: string, s: Partial<State>) => setState((all) => ({ ...all, [id]: { ...get(id), ...s } }));

  const animate = contextSafe((id: string, ok: boolean) => {
    if (prefersReducedMotion()) return;
    const el = `[data-q="${id}"] .fb-gap`;
    if (ok) gsap.fromTo(el, { scale: 1 }, { scale: 1.12, yoyo: true, repeat: 1, duration: 0.15, ease: "power2.out" });
    else gsap.fromTo(el, { x: -5 }, { x: 5, repeat: 5, yoyo: true, duration: 0.05, clearProps: "x" });
    gsap.fromTo(`[data-q="${id}"] .fb-expl`, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: 0.3, delay: 0.05 });
  });

  const check = (q: FillBlankQuestion) => {
    const s = get(q.id);
    if (!s.value.trim()) return;
    set(q.id, { checked: true });
    requestAnimationFrame(() => animate(q.id, isBlankCorrect(q, s.value)));
  };

  const checkAll = () => {
    const next = { ...state };
    for (const q of shown) {
      const s = next[q.id] ?? { value: "", checked: false, revealed: false };
      if (s.value.trim()) next[q.id] = { ...s, checked: true };
    }
    setState(next);
  };

  const attempted = shown.filter((q) => get(q.id).checked);
  const right = attempted.filter((q) => isBlankCorrect(q, get(q.id).value));
  const topics = Object.keys(DATABASE_MIDSEM_TOPIC_LABELS) as DatabaseMidsemTopic[];
  const pill = (on: boolean) =>
    `min-h-9 rounded-full border px-3 text-sm font-medium transition-colors ${on ? "border-accent bg-accent text-white" : "border-card-border bg-card text-body hover:border-accent"}`;

  return (
    <div ref={root} className="space-y-4">
      <div className="sticky top-[calc(var(--header-height,3.5rem)+0.5rem)] z-10 flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] border border-card-border bg-card/95 p-3 backdrop-blur">
        <button type="button" className={pill(topic === "all")} onClick={() => setTopic("all")} aria-pressed={topic === "all"}>
          All ({bank.length})
        </button>
        {topics.map((t) => (
          <button key={t} type="button" className={pill(topic === t)} onClick={() => setTopic(t)} aria-pressed={topic === t}>
            {DATABASE_MIDSEM_TOPIC_LABELS[t]} ({bank.filter((q) => q.topic === t).length})
          </button>
        ))}
        <span className="ml-auto font-mono text-sm text-heading" aria-live="polite">
          {right.length}/{attempted.length} correct
        </span>
        <button type="button" onClick={checkAll} className="min-h-9 rounded-[var(--radius-sm)] bg-accent px-3 text-sm font-semibold text-white hover:opacity-90">
          Check all
        </button>
        <button type="button" onClick={() => setState({})} className="min-h-9 rounded-[var(--radius-sm)] border border-card-border px-3 text-sm font-medium text-heading hover:border-accent">
          ↻ Reset
        </button>
      </div>

      <ol className="space-y-3">
        {shown.map((q, i) => {
          const s = get(q.id);
          const ok = s.checked && isBlankCorrect(q, s.value);
          const wrong = s.checked && !ok;
          const [before, after] = q.prompt.split("____");
          const width = Math.max(8, Math.max(...q.answers.map((a) => a.length)) + 3);
          return (
            <li key={q.id} data-q={q.id} className="rounded-[var(--radius-md)] border border-card-border bg-card p-4">
              <div className="flex items-start gap-3">
                <span className="mt-1 font-mono text-sm font-bold text-accent">{i + 1}.</span>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="leading-loose text-body">
                    {before}
                    <label className="sr-only" htmlFor={`gap-${q.id}`}>
                      Answer for question {i + 1}
                    </label>
                    <input
                      id={`gap-${q.id}`}
                      value={s.value}
                      autoComplete="off"
                      spellCheck={false}
                      onChange={(e) => set(q.id, { value: e.target.value, checked: false, revealed: s.revealed })}
                      onKeyDown={(e) => e.key === "Enter" && check(q)}
                      style={{ width: `${width}ch` }}
                      aria-invalid={wrong}
                      className={`fb-gap mx-1 inline-block rounded-[6px] border-b-2 px-1.5 py-0.5 text-center font-medium outline-none transition-colors ${
                        ok ? "border-success bg-success-bg text-success" : wrong ? "border-error bg-error-bg text-error" : "border-accent bg-accent-bg/60 text-heading focus:bg-accent-bg"
                      }`}
                    />
                    {after}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => check(q)} disabled={!s.value.trim()} className="min-h-8 rounded-[var(--radius-sm)] border border-accent px-3 text-xs font-semibold text-accent hover:bg-accent-bg disabled:opacity-40">
                      Check
                    </button>
                    <button type="button" onClick={() => set(q.id, { revealed: !s.revealed })} className="min-h-8 rounded-[var(--radius-sm)] px-2 text-xs font-medium text-secondary hover:text-accent">
                      {s.revealed ? "Hide answer" : "Show answer"}
                    </button>
                    {s.checked && (
                      <span className={`text-sm font-semibold ${ok ? "text-success" : "text-error"}`} role="status">
                        {ok ? "✓ Correct" : "✗ Not quite"}
                      </span>
                    )}
                  </div>
                  {(s.checked || s.revealed) && (
                    <div className="fb-expl space-y-1 border-l-2 border-success pl-3 text-sm text-body">
                      <p>
                        <strong className="text-heading">Answer: {q.answers[0]}</strong>
                        {q.answers.length > 1 && <span className="text-secondary"> (also accepted: {q.answers.slice(1).join(", ")})</span>}
                      </p>
                      <p>{q.explanation}</p>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
