"use client";

import Link from "next/link";
import { useProgress } from "@/lib/progress";

type ModuleItem = {
  slug: string;
  title: string;
  lessons: { id: string; href: string; title: string; summary: string; estimatedMinutes: number }[];
};

/** Modules as numbered sections, each listing its lessons with completion ticks. */
export default function ModuleList({ modules }: { modules: ModuleItem[] }) {
  const { state } = useProgress();
  return (
    <ol className="space-y-6">
      {modules.map((m, mi) => (
        <li key={m.slug} className="rounded-[var(--radius-lg)] border border-card-border bg-card shadow-[var(--shadow-sm)]">
          <h3 className="flex items-center gap-3 border-b border-card-border px-5 py-4 text-base font-semibold text-heading">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-bg font-mono text-sm text-accent">
              {mi + 1}
            </span>
            {m.title}
          </h3>
          <ol className="divide-y divide-card-border">
            {m.lessons.map((l, li) => {
              const done = Boolean(state.completed[l.id]);
              return (
                <li key={l.id}>
                  <Link href={l.href} className="group flex gap-4 px-5 py-4 transition-colors hover:bg-muted">
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                        done ? "border-success bg-success text-accent-contrast" : "border-card-border text-secondary"
                      }`}
                    >
                      {done ? "✓" : li + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-heading group-hover:text-accent">
                        {l.title}
                        {done && <span className="sr-only"> (completed)</span>}
                      </span>
                      <span className="mt-0.5 block text-sm text-body">{l.summary}</span>
                    </span>
                    <span className="shrink-0 text-xs text-secondary">{l.estimatedMinutes} min</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </li>
      ))}
    </ol>
  );
}
