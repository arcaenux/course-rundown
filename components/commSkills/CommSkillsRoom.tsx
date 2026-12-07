"use client";

import { useMemo, useState } from "react";
import CommSkillsQuestionCard, { type CommSkillsAnswerRecord } from "./CommSkillsQuestionCard";
import { commSkillsPastQuestions } from "@/lib/commSkills/pastQuestions";
import { commSkillsConceptQuestions } from "@/lib/commSkills/conceptBank";
import { commSkillsTopics, type CommSkillsSource } from "@/lib/commSkills/types";
import { trackInteract } from "@/lib/track";

const allBank = [...commSkillsPastQuestions, ...commSkillsConceptQuestions];
const allTopicIds = commSkillsTopics.map((t) => t.id);

type SourceFilter = "all" | CommSkillsSource;

const sourceFilters: { id: SourceFilter; label: string }[] = [
  { id: "all", label: "Both sections" },
  { id: "past-question", label: "Section A — Past Questions" },
  { id: "lecture-material", label: "Section B — Lecturer Material" },
];

export default function CommSkillsRoom() {
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [selectedTopics, setSelectedTopics] = useState<Set<string>>(new Set(allTopicIds));
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(CommSkillsAnswerRecord | null)[]>([]);

  const questions = useMemo(() => {
    return allBank.filter((q) => (sourceFilter === "all" || q.source === sourceFilter) && selectedTopics.has(q.topic));
  }, [sourceFilter, selectedTopics]);

  function toggleTopic(id: string) {
    setSelectedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllTopics() {
    setSelectedTopics((prev) => (prev.size === allTopicIds.length ? new Set() : new Set(allTopicIds)));
  }

  function start() {
    if (questions.length === 0) return;
    setStarted(true);
    setFinished(false);
    setIndex(0);
    setAnswers(new Array(questions.length).fill(null));
    trackInteract();
  }

  function handleAnswered(record: CommSkillsAnswerRecord) {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = record;
      return next;
    });
  }

  function goTo(i: number) {
    setIndex(Math.max(0, Math.min(questions.length - 1, i)));
    trackInteract();
  }

  function finish() {
    setFinished(true);
    trackInteract();
  }

  function restart() {
    setStarted(false);
    setFinished(false);
    setIndex(0);
    setAnswers([]);
    trackInteract();
  }

  if (!started) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-card-border bg-card p-5 sm:p-6 space-y-4">
          <p className="text-sm font-semibold text-heading">Choose a section</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {sourceFilters.map((f) => {
              const count = allBank.filter((q) => f.id === "all" || q.source === f.id).length;
              const active = sourceFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSourceFilter(f.id)}
                  className={`rounded-xl border-2 px-3 py-2.5 text-left text-sm transition-colors ${
                    active ? "border-accent bg-accent/10" : "border-card-border hover:border-accent"
                  }`}
                >
                  <span className="block font-medium text-heading">{f.label}</span>
                  <span className="text-xs text-secondary">{count} questions</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-card-border bg-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-heading">Filter by topic</p>
            <button type="button" onClick={toggleAllTopics} className="text-xs font-medium text-accent hover:underline">
              {selectedTopics.size === allTopicIds.length ? "Clear all" : "Select all"}
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {commSkillsTopics.map((t) => {
              const count = allBank.filter((q) => (sourceFilter === "all" || q.source === sourceFilter) && q.topic === t.id).length;
              return (
                <label
                  key={t.id}
                  className="flex items-center gap-2 rounded-xl border border-card-border px-3 py-2 text-sm cursor-pointer hover:border-accent transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={selectedTopics.has(t.id)}
                    onChange={() => toggleTopic(t.id)}
                    className="shrink-0 accent-[var(--accent)]"
                  />
                  <span className="flex-1 text-body">{t.label}</span>
                  <span className="text-xs text-secondary shrink-0">{count}q</span>
                </label>
              );
            })}
          </div>
          <p className="text-xs text-secondary">
            Section A preserves every past-exam question exactly as it appeared in the source, including the
            lecturer&rsquo;s own wording. Section B is a comprehensive concept bank built from the lecture slides,
            covering the same topics from multiple angles.
          </p>
          <button
            type="button"
            onClick={start}
            disabled={questions.length === 0}
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-accent text-accent-contrast text-sm font-semibold hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Start ({questions.length} question{questions.length === 1 ? "" : "s"})
          </button>
        </div>
      </div>
    );
  }

  if (finished) {
    const answered = answers.filter((a): a is CommSkillsAnswerRecord => a !== null);
    const score = answered.filter((a) => a.correct).length;
    const pct = Math.round((score / Math.max(1, answered.length)) * 100);
    const unanswered = questions.length - answered.length;
    return (
      <div className="rounded-2xl border border-card-border bg-card p-6 text-center space-y-4">
        <p className="text-2xl font-semibold text-heading">
          {score} / {answered.length} correct ({pct}%)
        </p>
        {unanswered > 0 && (
          <p className="text-sm text-secondary">
            {unanswered} question{unanswered === 1 ? "" : "s"} left unanswered out of {questions.length}.
          </p>
        )}
        <p className="text-sm text-body">
          {pct >= 80
            ? "Excellent work — you have a strong grip on this material."
            : pct >= 50
            ? "Solid effort — review the explanations above for the ones you missed and try again."
            : "This section needs more practice — re-read the relevant material, then retry."}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => setFinished(false)}
            className="px-6 py-2.5 rounded-full border border-card-border text-sm font-semibold text-body hover:border-accent transition-colors"
          >
            Review answers
          </button>
          <button
            type="button"
            onClick={restart}
            className="px-6 py-2.5 rounded-full bg-accent text-accent-contrast text-sm font-semibold hover:bg-accent-hover transition-colors"
          >
            Choose section again
          </button>
        </div>
      </div>
    );
  }

  const question = questions[index];
  const topicLabel = commSkillsTopics.find((t) => t.id === question.topic)?.label ?? question.topic;
  const answeredCount = answers.filter((a) => a !== null).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-secondary">
        <span>
          {topicLabel} — question {index + 1} of {questions.length}
        </span>
        <span>
          Answered: {answeredCount} / {questions.length}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full bg-accent transition-all"
          style={{ width: `${(answeredCount / questions.length) * 100}%` }}
        />
      </div>

      <div className="rounded-xl border border-card-border bg-card p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-secondary mb-2">Jump to any question</p>
        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
          {questions.map((q, i) => {
            const rec = answers[i];
            const isCurrent = i === index;
            let style = "border-card-border text-secondary hover:border-accent";
            if (isCurrent) style = "border-accent bg-accent text-accent-contrast font-semibold";
            else if (rec) style = rec.correct ? "border-success bg-success/10 text-success" : "border-error bg-error/10 text-error";
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goTo(i)}
                title={`Question ${i + 1}${rec ? (rec.correct ? " — answered correctly" : " — answered incorrectly") : " — unanswered"}`}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[11px] font-mono transition-colors ${style}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>

      <CommSkillsQuestionCard key={question.id} question={question} savedAnswer={answers[index]} onAnswered={handleAnswered} />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
          className="px-4 py-2 rounded-full border border-card-border text-sm font-medium text-body hover:border-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          ◀ Previous
        </button>
        <button
          type="button"
          onClick={() => goTo(index + 1)}
          disabled={index === questions.length - 1}
          className="px-4 py-2 rounded-full border border-card-border text-sm font-medium text-body hover:border-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next ▶
        </button>
        <button
          type="button"
          onClick={finish}
          className="ml-auto px-6 py-2 rounded-full bg-accent text-accent-contrast text-sm font-semibold hover:bg-accent-hover transition-colors"
        >
          Finish
        </button>
      </div>
    </div>
  );
}
