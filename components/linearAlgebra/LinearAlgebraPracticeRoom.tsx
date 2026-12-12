"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import StepControls from "@/components/anim/StepControls";
import SolutionStepView from "./SolutionStepView";
import {
  LA_QUESTIONS,
  LA_TOPICS,
  type LaQuestion,
  type LaTopic,
} from "@/lib/linearAlgebra/practiceBank";
import { isLaCorrect, laSteps } from "./TestYourself";

const STORAGE = "csm273-la-practice-v1";

type Progress = Record<string, boolean>;

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-sm transition-colors ${on ? "border-accent bg-accent text-accent-contrast" : "border-card-border text-body hover:border-accent"}`;
const btn =
  "rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

function Bar({ value, total, label }: { value: number; total: number; label: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm text-secondary">
        <span>{label}</span>
        <span>
          {value} / {total}
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function LinearAlgebraPracticeRoom({ initialTopic = "all" }: { initialTopic?: LaTopic | "all" }) {
  const [progress, setProgress] = useState<Progress>({});
  const [loaded, setLoaded] = useState(false);
  const [topic, setTopic] = useState<LaTopic | "all">(initialTopic);
  const [kind, setKind] = useState<"all" | "mcq" | "fill">("all");
  const [onlyMissed, setOnlyMissed] = useState(false);
  const [pos, setPos] = useState(0);
  const [answer, setAnswer] = useState<string | number | null>(null);
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState({ right: 0, tried: 0 });
  const [snapshot, setSnapshot] = useState<Progress>({});
  const reduced = useReducedMotion();

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) ?? "null") as Progress | null;
      if (saved) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setProgress(saved);
        setSnapshot(saved);
      }
    } catch {
      /* start fresh */
    }
    setLoaded(true);
  }, []);

  const pool = useMemo(
    () =>
      LA_QUESTIONS.filter(
        (d) =>
          (topic === "all" || d.topic === topic) &&
          (kind === "all" || d.type === kind) &&
          (!onlyMissed || !snapshot[d.id])
      ),
    [topic, kind, onlyMissed, snapshot]
  );

  const d: LaQuestion | undefined = pool[pos];
  const steps = useMemo(() => (d ? laSteps(d) : []), [d]);
  const right = !!d && checked && answer !== null && isLaCorrect(d, answer);
  const safeIndex = steps.length ? Math.min(stepIndex, steps.length - 1) : 0;

  useEffect(() => {
    if (!playing) return;
    const last = Math.max(0, steps.length - 1);
    const id = window.setInterval(() => {
      setStepIndex((i) => {
        const next = Math.min(last, i + 1);
        if (next >= last) setPlaying(false);
        return next;
      });
    }, 1500);
    return () => window.clearInterval(id);
  }, [playing, steps.length]);

  function save(next: Progress) {
    setProgress(next);
    try {
      localStorage.setItem(STORAGE, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  }

  function restart(nextTopic = topic, nextKind = kind, nextMissed = onlyMissed) {
    setSnapshot(progress);
    setPos(0);
    setAnswer(null);
    setChecked(false);
    setRevealed(false);
    setPlaying(false);
    setStepIndex(0);
    setScore({ right: 0, tried: 0 });
    setTopic(nextTopic);
    setKind(nextKind);
    setOnlyMissed(nextMissed);
  }

  function check(given: string | number) {
    if (!d || checked || given === "" || given === null) return;
    setAnswer(given);
    setChecked(true);
    const ok = isLaCorrect(d, given);
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), tried: s.tried + 1 }));
    if (ok) save({ ...progress, [d.id]: true });
  }

  function next() {
    setPos(pos + 1);
    setAnswer(null);
    setChecked(false);
    setRevealed(false);
    setPlaying(false);
    setStepIndex(0);
  }

  const answered = Object.keys(progress).length;
  const topicsPractised = new Set(LA_QUESTIONS.filter((q) => progress[q.id]).map((q) => q.topic)).size;

  if (!loaded) {
    return <p className="text-sm text-secondary">Loading your saved progress…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-2xl border border-card-border bg-card p-5 sm:grid-cols-3 sm:p-6">
        <Bar value={answered} total={LA_QUESTIONS.length} label="Questions answered correctly" />
        <Bar value={topicsPractised} total={LA_TOPICS.length} label="Topics practised" />
        <Bar value={score.right} total={score.tried} label="This session" />
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Topic">
          {[{ id: "all" as const, label: "All topics" }, ...LA_TOPICS].map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={topic === x.id}
              className={chip(topic === x.id)}
              onClick={() => restart(x.id, kind, onlyMissed)}
            >
              {x.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Question type">
          {(
            [
              ["all", "Both types"],
              ["mcq", "Multiple choice"],
              ["fill", "Fill in the blank"],
            ] as const
          ).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={kind === k} className={chip(kind === k)} onClick={() => restart(topic, k, onlyMissed)}>
              {label}
            </button>
          ))}
          <label className="ml-1 flex items-center gap-2 text-sm text-body">
            <input
              type="checkbox"
              className="accent-[var(--accent)]"
              checked={onlyMissed}
              onChange={(e) => restart(topic, kind, e.target.checked)}
            />
            Only ones I haven&apos;t got right yet
          </label>
          <button
            type="button"
            className="ml-auto text-sm text-secondary hover:text-accent hover:underline"
            onClick={() => {
              if (!window.confirm("Clear all your practice-room progress in this browser?")) return;
              save({});
              restart(topic, kind, onlyMissed);
            }}
          >
            Reset progress
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-card-border bg-card p-5 sm:p-6">
        {!d ? (
          <div className="space-y-3 text-center">
            <p className="text-lg font-semibold text-heading">{pool.length ? "End of this set" : "Nothing left in this set"}</p>
            {score.tried > 0 && (
              <p className="text-body">
                You scored {score.right} out of {score.tried} ({Math.round((score.right / score.tried) * 100)}%).
              </p>
            )}
            <button type="button" className={btn} onClick={() => restart()}>
              Start again
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between gap-2 text-sm text-secondary">
              <span>
                Question {pos + 1} of {pool.length} · {d.type === "mcq" ? "Multiple choice" : "Fill in the blank"} ·{" "}
                {LA_TOPICS.find((t) => t.id === d.topic)?.label}
              </span>
              <span>
                This session {score.right}/{score.tried}
              </span>
            </div>
            <p className="text-lg leading-relaxed text-heading">{d.question}</p>

            {d.type === "mcq" ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {d.options?.map((o, i) => {
                  let style = "border-card-border hover:border-accent";
                  if (checked && i === d.correctIndex) style = "border-success bg-success/10 text-success";
                  else if (checked && i === answer) style = "border-error bg-error/10 text-error";
                  else if (answer === i) style = "border-accent bg-accent/10";
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={checked}
                      onClick={() => check(i)}
                      className={`rounded-xl border px-3 py-2 text-left text-sm text-body transition-colors ${style}`}
                    >
                      <span className="mr-2 font-semibold">{String.fromCharCode(65 + i)}.</span>
                      {o}
                    </button>
                  );
                })}
              </div>
            ) : (
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  check(String(answer ?? "").trim());
                }}
              >
                <label htmlFor="la-drill-answer" className="sr-only">
                  Your answer
                </label>
                <input
                  id="la-drill-answer"
                  autoComplete="off"
                  spellCheck={false}
                  value={typeof answer === "string" ? answer : ""}
                  disabled={checked}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer — fractions and decimals are both fine"
                  className="min-w-0 flex-1 rounded-xl border border-card-border bg-transparent px-3 py-2 font-mono text-sm text-body outline-none focus:border-accent"
                />
                <button type="submit" className={btn} disabled={checked || answer === null || String(answer).trim() === ""}>
                  Check
                </button>
              </form>
            )}

            {checked && (
              <div
                className={`rounded-xl border p-3 text-sm ${right ? "border-success bg-success/10" : "border-error bg-error/10"}`}
                role="status"
              >
                <p className={`font-semibold ${right ? "text-success" : "text-error"}`}>
                  {right
                    ? "Correct."
                    : d.type === "mcq"
                      ? `The answer is ${String.fromCharCode(65 + (d.correctIndex ?? 0))}.`
                      : `Accepted answer: ${d.acceptableAnswers?.[0]}`}
                </p>
                <p className="mt-1 leading-relaxed text-body">{d.explanation}</p>
                {d.source && <p className="mt-1 text-xs text-secondary">{d.source}</p>}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {checked && steps.length > 0 && (
                <button
                  type="button"
                  className="rounded-full border border-card-border bg-card px-4 py-2 text-sm font-medium text-heading transition-colors hover:border-accent"
                  onClick={() => {
                    setRevealed((v) => !v);
                    setStepIndex(0);
                    setPlaying(!revealed && steps.length > 1);
                  }}
                >
                  {revealed ? "Hide steps" : "Play the steps"}
                </button>
              )}
              {checked && (
                <button type="button" className={btn} autoFocus onClick={next}>
                  Next question
                </button>
              )}
            </div>

            <AnimatePresence initial={false}>
              {checked && revealed && steps.length > 0 && (
                <motion.div
                  key="steps"
                  initial={reduced ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={reduced ? undefined : { opacity: 0, height: 0 }}
                  transition={{ duration: reduced ? 0 : 0.3 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-2 pt-1">
                    <AnimatePresence mode="wait" initial={false}>
                      <SolutionStepView key={safeIndex} step={steps[safeIndex]} index={safeIndex} total={steps.length} />
                    </AnimatePresence>
                    <StepControls
                      step={safeIndex}
                      total={steps.length}
                      onStep={(n) => {
                        setStepIndex(Math.max(0, Math.min(steps.length - 1, n)));
                        setPlaying(false);
                      }}
                      playing={playing}
                      onPlay={() => {
                        if (safeIndex >= steps.length - 1) setStepIndex(0);
                        setPlaying((v) => !v);
                      }}
                      onReplay={() => {
                        setStepIndex(0);
                        setPlaying(true);
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      <section className="rounded-2xl border border-card-border bg-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-heading">Topic coverage</h2>
        <p className="mt-1 text-sm text-body">
          Too few questions in a topic? Use the filters above, then check the matching lesson and work the examples with the interactive
          workbench.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {LA_TOPICS.map((t) => {
            const list = LA_QUESTIONS.filter((q) => q.topic === t.id);
            const done = list.filter((q) => progress[q.id]).length;
            return (
              <li key={t.id} className="rounded-[var(--radius-sm)] border border-card-border bg-muted/50 px-3 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium text-heading">{t.label}</span>
                  <span className={`text-xs ${done === list.length ? "font-semibold text-success" : "text-secondary"}`}>
                    {done} / {list.length}
                  </span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-accent" style={{ width: `${list.length ? (done / list.length) * 100 : 0}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
