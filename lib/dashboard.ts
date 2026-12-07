// Pure helpers behind the home dashboard. They take the saved progress and the
// course list and return what to show, so they are easy to unit-test.
import type { ProgressState } from "./progress";

export type DashLesson = { id: string; href: string; title: string; moduleTitle: string; estimatedMinutes: number };
export type DashCourse = {
  slug: string;
  title: string;
  code?: string;
  tagline: string;
  icon: string;
  lessons: DashLesson[];
  practice: { slug: string; title: string }[];
};

const DAY = 24 * 60 * 60 * 1000;

/** Local calendar day of a timestamp, as YYYY-MM-DD. */
export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Consecutive days, ending today (or yesterday, so the streak survives until tonight), with a completed lesson. */
export function studyStreak(completed: Record<string, number>, now: number): number {
  const days = new Set(Object.values(completed).map(dayKey));
  let cursor = days.has(dayKey(now)) ? now : now - DAY;
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor -= DAY;
  }
  return streak;
}

/** Lessons completed on each of the last `n` days, oldest first. */
export function recentActivity(completed: Record<string, number>, now: number, n = 7) {
  const counts = new Map<string, number>();
  for (const ms of Object.values(completed)) counts.set(dayKey(ms), (counts.get(dayKey(ms)) ?? 0) + 1);
  return Array.from({ length: n }, (_, i) => {
    const ms = now - (n - 1 - i) * DAY;
    const date = new Date(ms);
    return {
      key: dayKey(ms),
      short: date.toLocaleDateString("en-GB", { weekday: "narrow" }),
      long: date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }),
      count: counts.get(dayKey(ms)) ?? 0,
    };
  });
}

export function courseStats(course: DashCourse, state: ProgressState) {
  const done = course.lessons.filter((l) => state.completed[l.id]).length;
  return { done, total: course.lessons.length, percent: course.lessons.length ? Math.round((done / course.lessons.length) * 100) : 0 };
}

export function overallStats(courses: DashCourse[], state: ProgressState, now: number) {
  const lessons = courses.flatMap((c) => c.lessons);
  const doneLessons = lessons.filter((l) => state.completed[l.id]);
  return {
    lessonsDone: doneLessons.length,
    lessonsTotal: lessons.length,
    minutes: doneLessons.reduce((n, l) => n + l.estimatedMinutes, 0),
    streak: studyStreak(state.completed, now),
    coursesStarted: courses.filter((c) => c.lessons.some((l) => state.completed[l.id] || state.lastVisited[c.slug] === l.id)).length,
  };
}

/** The lesson to offer under "Continue": the one opened last, unless it's done, then the next one in its course. */
export function continueTarget(courses: DashCourse[], state: ProgressState) {
  const id = state.lastLesson ?? Object.values(state.lastVisited)[0];
  if (!id) return undefined;
  for (const course of courses) {
    const index = course.lessons.findIndex((l) => l.id === id);
    if (index === -1) continue;
    const lesson = state.completed[id] ? course.lessons.slice(index + 1).find((l) => !state.completed[l.id]) : course.lessons[index];
    return lesson ? { course, lesson, ...courseStats(course, state) } : undefined;
  }
  return undefined;
}

/** The first unfinished lesson of each started course (or of the first courses, for a new visitor). */
export function upNext(courses: DashCourse[], state: ProgressState, limit = 4) {
  const withLessons = courses.filter((c) => c.lessons.length > 0);
  const started = withLessons.filter((c) => c.lessons.some((l) => state.completed[l.id]) || state.lastVisited[c.slug]);
  const pool = started.length > 0 ? started : withLessons;
  return pool
    .map((course) => ({ course, lesson: course.lessons.find((l) => !state.completed[l.id]) }))
    .filter((x): x is { course: DashCourse; lesson: DashLesson } => Boolean(x.lesson))
    .slice(0, limit);
}
