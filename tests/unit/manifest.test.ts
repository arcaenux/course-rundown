import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  getAdjacentLessons,
  getAllLessons,
  getCourse,
  getCourseLessons,
  getCourses,
  getLegacyAnchorMap,
  getLesson,
} from "@/lib/content/manifest";

describe("course manifest", () => {
  it("lists every course, the current semester's Linear Algebra and Database courses first", () => {
    const slugs = getCourses().map((c) => c.slug);
    expect(slugs.slice(0, 3)).toEqual(["linear-algebra", "database", "electronics"]);
    expect(slugs).toEqual(expect.arrayContaining(["linear-algebra", "database", "cpp", "networking", "econs", "discrete-maths", "statistics", "comm-skills"]));
  });

  it("gives every lesson a unique id and a matching URL", () => {
    const lessons = getAllLessons();
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
    for (const l of lessons) expect(l.href).toBe(`/courses/${l.id}`);
  });

  it("generates a route file for every lesson", () => {
    for (const l of getAllLessons()) {
      const file = path.join("app", "(site)", "(lessons)", "courses", ...l.id.split("/"), "page.tsx");
      expect(fs.existsSync(file), file).toBe(true);
    }
  });

  it("finds a lesson by its URL parts", () => {
    const found = getLesson("electronics", "diodes", "ideal-diode");
    expect(found?.lesson.title).toBe("The ideal diode");
    expect(found?.module.slug).toBe("diodes");
    expect(getLesson("electronics", "diodes", "nope")).toBeUndefined();
  });

  it("orders lessons by module, then by lesson order", () => {
    for (const course of getCourses())
      for (const m of course.modules) {
        const orders = m.lessons.map((l) => l.order);
        expect(orders).toEqual([...orders].sort((a, b) => a - b));
      }
  });
});

describe("previous / next", () => {
  const course = getCourse("electronics")!;
  const lessons = getCourseLessons(course);

  it("has no previous lesson at the start and no next lesson at the end", () => {
    expect(getAdjacentLessons(course, lessons[0].id).previous).toBeUndefined();
    expect(getAdjacentLessons(course, lessons.at(-1)!.id).next).toBeUndefined();
  });

  it("crosses module boundaries", () => {
    const { previous, next } = getAdjacentLessons(course, "electronics/pn-junction/junction-formation");
    expect(previous?.id).toBe("electronics/semiconductor-fundamentals/doping");
    expect(next?.id).toBe("electronics/pn-junction/biasing-and-breakdown");
  });

  it("links each lesson to its neighbours in both directions", () => {
    for (let i = 1; i < lessons.length; i++) {
      expect(getAdjacentLessons(course, lessons[i].id).previous?.id).toBe(lessons[i - 1].id);
      expect(getAdjacentLessons(course, lessons[i - 1].id).next?.id).toBe(lessons[i].id);
    }
  });

  it("returns nothing for an unknown lesson", () => {
    expect(getAdjacentLessons(course, "electronics/x/y")).toEqual({});
  });
});

describe("legacy #part-N anchors", () => {
  it("map every CS1 section to a lesson in the same course", () => {
    for (const course of getCourses()) {
      const map = getLegacyAnchorMap(course);
      for (const href of Object.values(map)) expect(href.startsWith(`/courses/${course.slug}/`)).toBe(true);
    }
    expect(Object.keys(getLegacyAnchorMap(getCourse("cpp")!)).length).toBeGreaterThan(0);
  });
});
