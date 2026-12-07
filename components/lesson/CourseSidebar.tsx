"use client";

import Link from "next/link";
import { useProgress } from "@/lib/progress";

type SidebarModule = { slug: string; title: string; lessons: { id: string; href: string; title: string }[] };

function LessonLinks({ modules, currentId }: { modules: SidebarModule[]; currentId?: string }) {
  const { state } = useProgress();
  return (
    <div className="space-y-6">
      {modules.map((m, mi) => (
        <div key={m.slug}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-secondary">
            {mi + 1}. {m.title}
          </p>
          <ol className="space-y-0.5">
            {m.lessons.map((l) => {
              const active = l.id === currentId;
              const done = Boolean(state.completed[l.id]);
              return (
                <li key={l.id}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-9 items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-sm transition-colors ${
                      active ? "bg-accent-bg font-semibold text-accent" : "text-body hover:bg-muted hover:text-accent"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                        done ? "border-success bg-success text-accent-contrast" : "border-card-border"
                      }`}
                    >
                      {done ? "✓" : ""}
                    </span>
                    <span>{l.title}</span>
                    {done && <span className="sr-only">(completed)</span>}
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** Course navigation: a sticky side rail on desktop, a collapsible panel on mobile. */
export default function CourseSidebar({
  courseTitle,
  courseHref,
  modules,
  currentId,
}: {
  courseTitle: string;
  courseHref: string;
  modules: SidebarModule[];
  currentId?: string;
}) {
  return (
    <>
      <details className="border-b border-card-border bg-muted lg:hidden">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold text-heading">
          Course contents
        </summary>
        <nav aria-label="Course contents" className="px-4 pb-5">
          <LessonLinks modules={modules} currentId={currentId} />
        </nav>
      </details>
      <aside className="hidden w-72 shrink-0 border-r border-card-border lg:block">
        <nav
          aria-label="Course contents"
          className="sticky top-[var(--header-height)] max-h-[calc(100vh-var(--header-height))] overflow-y-auto px-5 py-8"
        >
          <Link href={courseHref} className="mb-5 block text-sm font-semibold text-heading hover:text-accent">
            {courseTitle}
          </Link>
          <LessonLinks modules={modules} currentId={currentId} />
        </nav>
      </aside>
    </>
  );
}
