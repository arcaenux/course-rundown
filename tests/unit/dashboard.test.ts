import { describe, expect, it } from "vitest";
import { continueTarget, dayKey, overallStats, recentActivity, studyStreak, upNext, type DashCourse } from "@/lib/dashboard";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date(2026, 11, 7, 18, 0).getTime();

const lesson = (id: string, minutes = 20) => ({ id, href: `/${id}`, title: id, moduleTitle: "m", estimatedMinutes: minutes });
const courses: DashCourse[] = [
  { slug: "a", title: "A", tagline: "", icon: "cpp", lessons: [lesson("a/1"), lesson("a/2"), lesson("a/3")], practice: [] },
  { slug: "b", title: "B", tagline: "", icon: "chip", lessons: [lesson("b/1", 30)], practice: [] },
  { slug: "c", title: "C", tagline: "", icon: "comms", lessons: [], practice: [] },
];

describe("studyStreak", () => {
  it("counts consecutive days ending today", () => {
    expect(studyStreak({ x: now, y: now - DAY, z: now - 2 * DAY, w: now - 4 * DAY }, now)).toBe(3);
  });
  it("keeps yesterday's streak alive until today ends", () => {
    expect(studyStreak({ x: now - DAY, y: now - 2 * DAY }, now)).toBe(2);
  });
  it("is zero with no recent activity", () => {
    expect(studyStreak({ x: now - 3 * DAY }, now)).toBe(0);
  });
});

describe("recentActivity", () => {
  it("returns seven days, oldest first, ending today", () => {
    const days = recentActivity({ x: now, y: now - 2 * 60 * 60 * 1000, z: now - 6 * DAY }, now);
    expect(days).toHaveLength(7);
    expect(days[6]).toMatchObject({ key: dayKey(now), count: 2 });
    expect(days[0].count).toBe(1);
  });
});

describe("overallStats", () => {
  it("adds up lessons, minutes and started courses", () => {
    const stats = overallStats(courses, { completed: { "a/1": now, "b/1": now }, lastVisited: {} }, now);
    expect(stats).toMatchObject({ lessonsDone: 2, lessonsTotal: 4, minutes: 50, streak: 1, coursesStarted: 2 });
  });
});

describe("continueTarget", () => {
  it("offers the last opened lesson", () => {
    expect(continueTarget(courses, { completed: {}, lastVisited: { a: "a/2" }, lastLesson: "a/2" })?.lesson.id).toBe("a/2");
  });
  it("moves on to the next unfinished lesson when the last one is done", () => {
    const state = { completed: { "a/2": now }, lastVisited: { a: "a/2" }, lastLesson: "a/2" };
    expect(continueTarget(courses, state)?.lesson.id).toBe("a/3");
  });
  it("is empty for a new visitor", () => {
    expect(continueTarget(courses, { completed: {}, lastVisited: {} })).toBeUndefined();
  });
});

describe("upNext", () => {
  it("suggests the first lessons of courses with lessons for a new visitor", () => {
    expect(upNext(courses, { completed: {}, lastVisited: {} }).map((x) => x.lesson.id)).toEqual(["a/1", "b/1"]);
  });
  it("only suggests started courses once there is progress", () => {
    expect(upNext(courses, { completed: { "a/1": now }, lastVisited: {} }).map((x) => x.lesson.id)).toEqual(["a/2"]);
  });
});
