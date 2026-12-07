"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import CourseCard, { type CourseCardData } from "@/components/course/CourseCard";
import CourseIcon from "@/components/course/CourseIcon";
import { useProgress, type ProgressState } from "@/lib/progress";
import { continueTarget, courseStats, overallStats, recentActivity, upNext, type DashCourse } from "@/lib/dashboard";
import type { Course } from "@/lib/content/manifest";

// ─── Client-only values ─────────────────────────────────────────────────────
// The server renders neutral text; the browser fills in the greeting and dates
// right after hydration (no mismatch, because useSyncExternalStore handles it).
const noop = () => () => {};
const minuteNow = () => Math.floor(Date.now() / 60000) * 60000;

function greetingFor(hour: number) {
  if (hour < 5) return "Up late?";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function useNow() {
  return useSyncExternalStore(noop, minuteNow, () => 0);
}

function formatMinutes(total: number) {
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

// ─── Pieces ─────────────────────────────────────────────────────────────────

function Panel({ title, action, children, labelledBy }: { title: string; action?: ReactNode; children: ReactNode; labelledBy: string }) {
  return (
    <section aria-labelledby={labelledBy} className="rounded-[var(--radius-lg)] border border-card-border bg-card p-5 shadow-[var(--shadow-sm)]">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 id={labelledBy} className="text-base font-semibold text-heading">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A winding route with one checkpoint per lesson (up to 8): the logo's idea, drawn from real progress. */
function RouteArt({ total, done }: { total: number; done: number }) {
  const n = Math.max(2, Math.min(total, 8));
  const filled = Math.round((done / Math.max(total, 1)) * n);
  const points = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return { x: 20 + t * 220, y: 70 + Math.sin(t * Math.PI * 1.6 + 0.4) * 34 };
  });
  const d = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 260 140" className="h-full w-full" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 9" />
      {points.map((p, i) => {
        const last = i === n - 1;
        const isDone = i < filled;
        return (
          <g key={i}>
            <circle
              cx={p.x}
              cy={p.y}
              r={last ? 12 : 7}
              fill={isDone || last ? "currentColor" : "var(--highlight)"}
              stroke="currentColor"
              strokeWidth="2.5"
            />
            {last && <path d={`M${p.x - 5} ${p.y} l3.5 3.5 6.5-7`} fill="none" stroke="var(--highlight)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        );
      })}
    </svg>
  );
}

function ContinueBanner({ courses, state, featured }: { courses: DashCourse[]; state: ProgressState; featured?: DashCourse }) {
  const target = continueTarget(courses, state);
  const course = target?.course ?? featured;
  const lesson = target?.lesson ?? featured?.lessons[0];
  if (!course || !lesson) return null;
  const stats = courseStats(course, state);

  return (
    <section
      aria-labelledby="continue-heading"
      className="relative overflow-hidden rounded-[var(--radius-lg)] bg-highlight p-6 text-highlight-contrast sm:p-8"
    >
      <div className="relative z-10 max-w-xl">
        <p className="text-xs font-semibold uppercase tracking-wider opacity-80">
          {target ? "Pick up where you left off" : "New here? Start with the newest course"}
        </p>
        <h2 id="continue-heading" className="mt-2 text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
          {lesson.title}
        </h2>
        <p className="mt-1.5 text-sm font-medium opacity-85">
          {course.title} · {lesson.moduleTitle} · {lesson.estimatedMinutes} min
        </p>
        {target && (
          <div className="mt-4 flex max-w-xs items-center gap-3 text-xs font-semibold">
            <div
              role="progressbar"
              aria-label={`${course.title} progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={stats.percent}
              className="h-2 flex-1 overflow-hidden rounded-full bg-highlight-contrast/15"
            >
              <div className="h-full rounded-full bg-highlight-contrast" style={{ width: `${stats.percent}%` }} />
            </div>
            {stats.done}/{stats.total}
          </div>
        )}
        <Link
          href={lesson.href}
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-highlight-contrast px-5 text-sm font-semibold text-highlight transition-transform hover:-translate-y-0.5"
        >
          {target ? "Continue lesson" : "Start learning"}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
      <div className="pointer-events-none absolute -bottom-4 right-2 hidden h-44 w-80 text-highlight-contrast sm:block">
        <RouteArt total={stats.total} done={stats.done} />
      </div>
    </section>
  );
}

function StatTile({ label, value, hint, children }: { label: string; value: string; hint: string; children: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-card-border bg-card p-4 shadow-[var(--shadow-sm)]">
      <div className="flex items-center gap-2 text-secondary">
        <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-muted text-heading" aria-hidden="true">
          {children}
        </span>
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-heading">{value}</p>
      <p className="mt-0.5 text-xs text-secondary">{hint}</p>
    </div>
  );
}

const svg = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Stats({ courses, state, now }: { courses: DashCourse[]; state: ProgressState; now: number }) {
  const s = overallStats(courses, state, now || Date.UTC(2000, 0, 1));
  const streak = now ? s.streak : 0;
  return (
    <section aria-label="Your numbers" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <StatTile label="Lessons done" value={`${s.lessonsDone}`} hint={`of ${s.lessonsTotal} lessons`}>
        <svg {...svg}>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </StatTile>
      <StatTile label="Study time" value={formatMinutes(s.minutes)} hint="from completed lessons">
        <svg {...svg}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      </StatTile>
      <StatTile label="Streak" value={`${streak} day${streak === 1 ? "" : "s"}`} hint="a lesson a day keeps it going">
        <svg {...svg}>
          <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 2 1.3 3 2.5 3C11 9 11 6 12 3Z" />
        </svg>
      </StatTile>
      <StatTile label="Courses started" value={`${s.coursesStarted}`} hint={`of ${courses.filter((c) => c.lessons.length).length} with lessons`}>
        <svg {...svg}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
        </svg>
      </StatTile>
    </section>
  );
}

type Filter = "all" | "progress" | "new";
const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "progress", label: "In progress" },
  { id: "new", label: "Not started" },
];

function YourCourses({ cards, courses, state }: { cards: CourseCardData[]; courses: DashCourse[]; state: ProgressState }) {
  const [filter, setFilter] = useState<Filter>("all");
  const started = (slug: string) => {
    const c = courses.find((x) => x.slug === slug);
    return Boolean(c && (c.lessons.some((l) => state.completed[l.id]) || state.lastVisited[slug]));
  };
  const shown = cards.filter((c) => filter === "all" || (filter === "progress" ? started(c.slug) : !started(c.slug)));

  return (
    <section aria-labelledby="courses-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="courses-heading" className="text-xl font-semibold text-heading">
          Your courses
        </h2>
        <Link href="/courses" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
          Browse courses
        </Link>
      </div>
      <div role="group" aria-label="Filter courses" className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`min-h-9 rounded-full border px-4 text-sm font-medium transition-colors ${
              filter === f.id ? "border-ink bg-ink text-ink-contrast" : "border-card-border bg-card text-body hover:border-heading"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
      {shown.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {shown.map((c) => (
            <CourseCard key={c.slug} course={c} />
          ))}
        </div>
      ) : (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-card-border p-6 text-sm text-secondary">
          {filter === "progress"
            ? "Nothing in progress yet. Open any lesson and it shows up here."
            : "You've started every course. Nice."}
        </p>
      )}
    </section>
  );
}

function Activity({ state, now }: { state: ProgressState; now: number }) {
  const days = now ? recentActivity(state.completed, now) : [];
  const total = days.reduce((n, d) => n + d.count, 0);
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <Panel title="This week" labelledBy="activity-heading" action={<span className="text-xs text-secondary">{total} lesson{total === 1 ? "" : "s"} done</span>}>
      <div aria-hidden="true" className="flex h-32 items-end gap-2">
        {(days.length ? days : Array.from({ length: 7 }, (_, i) => ({ key: `${i}`, short: "", long: "", count: 0 }))).map((d, i) => (
          <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <div
              className={`w-full max-w-8 rounded-[8px] transition-[height] ${i === 6 ? "bg-highlight" : d.count ? "bg-ink" : "bg-card-border"}`}
              style={{ height: `${Math.max(8, (d.count / max) * 100)}%` }}
            />
            <span className={`text-[11px] ${i === 6 ? "font-semibold text-heading" : "text-secondary"}`}>{d.short || "·"}</span>
          </div>
        ))}
      </div>
      <ul className="sr-only">
        {days.map((d) => (
          <li key={d.key}>
            {d.long}: {d.count} lesson{d.count === 1 ? "" : "s"} completed
          </li>
        ))}
      </ul>
      {total === 0 && <p className="mt-3 text-xs text-secondary">Finish a lesson with “Mark as complete” and it’s counted here.</p>}
    </Panel>
  );
}

function UpNext({ courses, state }: { courses: DashCourse[]; state: ProgressState }) {
  const items = upNext(courses, state);
  return (
    <Panel title="Up next" labelledBy="upnext-heading">
      <ol className="space-y-1">
        {items.map(({ course, lesson }) => (
          <li key={lesson.id}>
            <Link href={lesson.href} className="group -mx-2 flex items-center gap-3 rounded-[var(--radius-md)] p-2 transition-colors hover:bg-muted">
              <span data-tint={course.icon} className="course-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)]">
                <CourseIcon name={course.icon as Course["icon"]} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-heading">{lesson.title}</span>
                <span className="block truncate text-xs text-secondary">
                  {course.code ?? course.title} · {lesson.estimatedMinutes} min
                </span>
              </span>
              <span aria-hidden="true" className="text-secondary transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function Practice({ courses }: { courses: DashCourse[] }) {
  const tools = courses.flatMap((c) => c.practice.slice(0, 1).map((p) => ({ course: c, tool: p })));
  return (
    <Panel title="Practise for the exam" labelledBy="practice-heading">
      <ul className="space-y-1">
        {tools.map(({ course, tool }) => (
          <li key={`${course.slug}/${tool.slug}`}>
            <Link
              href={`/courses/${course.slug}/practice/${tool.slug}`}
              className="-mx-2 flex items-center justify-between gap-3 rounded-[var(--radius-md)] p-2 text-sm transition-colors hover:bg-muted"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium text-heading">{tool.title}</span>
                <span className="block truncate text-xs text-secondary">{course.title}</span>
              </span>
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-secondary">
                {course.practice.length} tool{course.practice.length === 1 ? "" : "s"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function Dashboard({
  courses,
  cards,
  featuredSlug,
  questionTotal,
  aside,
}: {
  courses: DashCourse[];
  cards: CourseCardData[];
  featuredSlug: string;
  questionTotal: number;
  aside?: ReactNode;
}) {
  const { state } = useProgress();
  const now = useNow();
  const greeting = useSyncExternalStore(noop, () => greetingFor(new Date().getHours()), () => "Welcome");
  const today = now ? new Date(now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : "Your study dashboard";
  const lessonTotal = courses.reduce((n, c) => n + c.lessons.length, 0);

  return (
    <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-8">
          <header>
            <p className="text-sm text-secondary">{today}</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-heading sm:text-4xl">{greeting}.</h1>
            <p className="mt-2 max-w-2xl text-body">
              {lessonTotal} lessons and {questionTotal.toLocaleString("en-GB")} practice questions across {courses.length} courses. Your progress
              stays in this browser: no account needed.
            </p>
          </header>
          <ContinueBanner courses={courses} state={state} featured={courses.find((c) => c.slug === featuredSlug)} />
          <Stats courses={courses} state={state} now={now} />
          <YourCourses cards={cards} courses={courses} state={state} />
        </div>
        <aside aria-label="Study planner" className="space-y-6">
          <Activity state={state} now={now} />
          <UpNext courses={courses} state={state} />
          <Practice courses={courses} />
        </aside>
      </div>
      {aside}
    </main>
  );
}

