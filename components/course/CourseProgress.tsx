"use client";

import Link from "next/link";
import ProgressBar from "@/components/ui/ProgressBar";
import { buttonClasses } from "@/components/ui/Button";
import { useProgress } from "@/lib/progress";

/** Progress for one course, read from this browser's saved progress. */
export default function CourseProgress({
  lessonIds,
  compact = false,
  courseSlug,
  lessons,
}: {
  lessonIds: string[];
  compact?: boolean;
  courseSlug?: string;
  lessons?: { id: string; href: string; title: string }[];
}) {
  const { state } = useProgress();
  const done = lessonIds.filter((id) => state.completed[id]).length;
  const percent = lessonIds.length ? (done / lessonIds.length) * 100 : 0;

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <ProgressBar value={percent} label="Course progress" />
        <span className="shrink-0 text-xs text-secondary">
          {done}/{lessonIds.length}
        </span>
      </div>
    );
  }

  // Full version: progress plus a "start" or "continue" button.
  const lastId = courseSlug ? state.lastVisited[courseSlug] : undefined;
  const next = lessons?.find((l) => l.id === lastId) ?? lessons?.find((l) => !state.completed[l.id]) ?? lessons?.[0];
  const started = done > 0 || Boolean(lastId);

  return (
    <div className="rounded-[var(--radius-lg)] border border-card-border bg-card p-5 shadow-[var(--shadow-sm)]">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-heading">Your progress</p>
        <p className="text-sm text-secondary">
          {done} of {lessonIds.length} lessons complete
        </p>
      </div>
      <ProgressBar value={percent} label="Course progress" className="mt-3" />
      {next && (
        <Link href={next.href} className={buttonClasses("primary", "md", "mt-4 w-full sm:w-auto")}>
          {started ? "Continue" : "Start"}: {next.title} →
        </Link>
      )}
      <p className="mt-3 text-xs text-secondary">Progress is saved in this browser only.</p>
    </div>
  );
}
