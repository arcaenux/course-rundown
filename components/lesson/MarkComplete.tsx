"use client";

import { useEffect } from "react";
import { useProgress } from "@/lib/progress";
import { buttonClasses } from "@/components/ui/Button";

/** Toggle for "I've finished this lesson". Also records the lesson as the course's last visited one. */
export default function MarkComplete({ lessonId, courseSlug }: { lessonId: string; courseSlug: string }) {
  const { state, setCompleted, markVisited } = useProgress();
  const done = Boolean(state.completed[lessonId]);

  useEffect(() => {
    markVisited(courseSlug, lessonId);
  }, [courseSlug, lessonId, markVisited]);

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border border-card-border bg-muted px-5 py-4">
      <p className="mr-auto text-sm text-body">{done ? "Nice work — this lesson is marked as complete." : "Finished this lesson?"}</p>
      <button
        type="button"
        aria-pressed={done}
        onClick={() => setCompleted(lessonId, !done)}
        className={buttonClasses(done ? "secondary" : "primary", "md")}
      >
        {done ? "✓ Completed (undo)" : "Mark as complete"}
      </button>
    </div>
  );
}
