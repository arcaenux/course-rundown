"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import StepControls from "@/components/anim/StepControls";
import SolutionStepView from "./SolutionStepView";
import { LA_QUESTIONS, type LaQuestion, type LaTopic } from "@/lib/linearAlgebra/practiceBank";
import { parseRat } from "@/lib/linearAlgebra/rational";
import type { Step } from "@/lib/linearAlgebra/types";

function normalise(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[−–—]/g, "-")
    .replace(/\s+/g, "")
    .replace(/^x\d+=/, "");
}

function sameNumber(a: string, b: string): boolean {
  const x = parseRat(a);
  const y = parseRat(b);
  if (!x || !y) return false;
  return x.n * y.d === y.n * x.d;
}

export function isLaCorrect(question: LaQuestion, value: string | number): boolean {
  if (question.type === "mcq") return Number(value) === question.correctIndex;
  const answer = normalise(String(value));
  const accepted = question.acceptableAnswers ?? [];
  return accepted.some((candidate) => normalise(candidate) === answer || sameNumber(candidate, answer));
}

export function laSteps(question: LaQuestion): Step[] {
  return (question.steps ?? []).map((s) => ({ title: s.reason, equation: s.statement }));
}

function QuestionCard({ question, n }: { question: LaQuestion; n: number }) {
  const reduced = useReducedMotion();
  const [choice, setChoice] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const value = question.type === "mcq" ? choice : text;
  const correct = checked && value !== null && isLaCorrect(question, value);
  const steps = useMemo(() => laSteps(question), [question]);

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

  const safeIndex = steps.length ? Math.min(stepIndex, steps.length - 1) : 0;

  function check() {
    if (value === null || String(value).trim() === "") return;
    setChecked(true);
    setRevealed(false);
    setPlaying(false);
    setStepIndex(0);
  }

  function reveal() {
    setRevealed(true);
    setStepIndex(0);
    setPlaying(steps.length > 1);
  }

  return (
    <article className="not-prose rounded-[var(--radius-md)] border border-card-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start gap-2">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-contrast">
          {n}
        </span>
        <p className="min-w-0 flex-1 text-[0.98rem] font-medium leading-relaxed text-heading">{question.question}</p>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-secondary">
          {question.type === "mcq" ? "Multiple choice" : "Fill in"}
          {question.difficulty === "hard" ? " · challenge" : ""}
        </span>
      </div>

      {question.type === "mcq" ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {question.options?.map((option, i) => {
            let style = "border-card-border hover:border-accent";
            if (checked && i === question.correctIndex) style = "border-success bg-success/10 text-success";
            else if (checked && i === choice) style = "border-error bg-error/10 text-error";
            else if (choice === i) style = "border-accent bg-accent/10";
            return (
              <button
                key={i}
                type="button"
                disabled={correct}
                aria-pressed={choice === i}
                onClick={() => {
                  setChoice(i);
                  setChecked(false);
                }}
                className={`rounded-xl border px-3 py-2 text-left text-sm text-body transition-colors ${style}`}
              >
                <span className="mr-2 font-semibold">{String.fromCharCode(65 + i)}.</span>
                {option}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor={`la-answer-${question.id}`}>
            Your answer
          </label>
          <input
            id={`la-answer-${question.id}`}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setChecked(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                check();
              }
            }}
            disabled={correct}
            spellCheck={false}
            autoComplete="off"
            placeholder="Type your answer — fractions and decimals are both fine"
            className="min-w-0 flex-1 rounded-xl border border-card-border bg-transparent px-3 py-2 font-mono text-sm text-heading outline-none focus:border-accent"
          />
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={check}
          disabled={correct || value === null || String(value).trim() === ""}
          className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          Check answer
        </button>
        <button
          type="button"
          onClick={reveal}
          className="rounded-full border border-card-border bg-card px-4 py-2 text-sm font-medium text-heading transition-colors hover:border-accent"
        >
          {revealed ? "Replay solution" : "Show step-by-step solution"}
        </button>
        {question.source && <span className="ml-auto text-[11px] text-secondary">{question.source}</span>}
      </div>

      {checked && (
        <p
          className={`mt-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium ${
            correct ? "bg-success/10 text-success" : "bg-error/10 text-error"
          }`}
          role="status"
        >
          {correct
            ? "Correct."
            : question.type === "mcq"
              ? "Not quite. Change your choice and check again, or open the solution."
              : "Not quite. Edit your answer and check again, or open the solution."}
        </p>
      )}

      <AnimatePresence initial={false}>
        {revealed && (
          <motion.div
            key="solution"
            initial={reduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduced ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: reduced ? 0 : 0.3 }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-3 border-t border-card-border pt-3">
              <div className="rounded-[var(--radius-sm)] bg-muted px-3 py-2 text-sm leading-relaxed text-body">
                <span className="font-semibold text-heading">Answer: </span>
                {question.type === "mcq"
                  ? `${String.fromCharCode(65 + (question.correctIndex ?? 0))}. ${question.options?.[question.correctIndex ?? 0] ?? ""}`
                  : question.acceptableAnswers?.[0]}
                <span className="mt-1 block">{question.explanation}</span>
              </div>

              {steps.length > 0 && (
                <>
                  <AnimatePresence mode="wait" initial={false}>
                    <SolutionStepView key={safeIndex} step={steps[safeIndex]} index={safeIndex} total={steps.length} />
                  </AnimatePresence>
                  <StepControls
                    step={safeIndex}
                    total={steps.length}
                    onStep={(next) => {
                      setStepIndex(Math.max(0, Math.min(steps.length - 1, next)));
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
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

/**
 * An in-lesson test: a short set of questions with editable answers and a
 * revealed, animated, step-by-step solution. Choose questions by id or topic.
 */
export default function TestYourself({
  ids,
  topic,
  limit,
  heading = "Check yourself",
  intro,
}: {
  ids?: string[];
  topic?: LaTopic;
  limit?: number;
  heading?: string;
  intro?: string;
}) {
  const questions = useMemo(() => {
    const chosen = ids
      ? ids.map((id) => LA_QUESTIONS.find((q) => q.id === id)).filter((q): q is LaQuestion => !!q)
      : LA_QUESTIONS.filter((q) => q.topic === topic);
    return limit ? chosen.slice(0, limit) : chosen;
  }, [ids, topic, limit]);

  if (!questions.length) return null;

  return (
    <section className="not-prose my-8 space-y-3" aria-label={heading}>
      <div>
        <h3 className="text-lg font-semibold text-heading">{heading}</h3>
        <p className="mt-0.5 text-sm leading-relaxed text-body">
          {intro ?? "Answer first, then open the solution: it plays one reasoned step at a time, and the controls let you go back, pause or replay."}
        </p>
      </div>
      {questions.map((q, i) => (
        <QuestionCard key={q.id} question={q} n={i + 1} />
      ))}
    </section>
  );
}
