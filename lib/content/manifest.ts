// Typed, read-only access to the generated course manifest.
// The manifest is produced by scripts/build-content.mjs from content/courses.
import manifestJson from "@/content/generated/manifest.json";

export type Heading = { depth: number; text: string; id: string };

export type Lesson = {
  id: string; // "course/module/lesson"
  href: string;
  title: string;
  slug: string;
  course: string;
  module: string;
  order: number;
  summary: string;
  objectives: string[];
  estimatedMinutes: number;
  prerequisites: string[];
  tags: string[];
  sourceSlides: string[];
  legacyIds: string[];
  headings: Heading[];
};

export type Module = { slug: string; title: string; summary?: string; order: number; lessons: Lesson[] };

export type PracticeTool = { slug: string; title: string; description: string };

export type Course = {
  slug: string;
  title: string;
  code?: string;
  tagline: string;
  description: string;
  order: number;
  icon: "cpp" | "network" | "econs" | "graph" | "stats" | "comms" | "chip" | "java" | "database" | "terminal" | "matrix";
  modules: Module[];
  practice: PracticeTool[];
};

const courses = (manifestJson as { courses: Course[] }).courses;

export function getCourses(): Course[] {
  return courses;
}

export function getCourse(slug: string): Course | undefined {
  return courses.find((c) => c.slug === slug);
}

/** All lessons of a course in reading order (module order, then lesson order). */
export function getCourseLessons(course: Course): Lesson[] {
  return course.modules.flatMap((m) => m.lessons);
}

export function getAllLessons(): Lesson[] {
  return courses.flatMap(getCourseLessons);
}

export function getLesson(courseSlug: string, moduleSlug: string, lessonSlug: string) {
  const course = getCourse(courseSlug);
  const mod = course?.modules.find((m) => m.slug === moduleSlug);
  const lesson = mod?.lessons.find((l) => l.slug === lessonSlug);
  if (!course || !mod || !lesson) return undefined;
  return { course, module: mod, lesson };
}

export function getLessonById(id: string): Lesson | undefined {
  return getAllLessons().find((l) => l.id === id);
}

/** Previous and next lesson inside the same course, crossing module boundaries. */
export function getAdjacentLessons(course: Course, lessonId: string): { previous?: Lesson; next?: Lesson } {
  const lessons = getCourseLessons(course);
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (index === -1) return {};
  return { previous: lessons[index - 1], next: lessons[index + 1] };
}

/** Maps old in-page anchors (e.g. "part-5") of a course to their new lesson URL. */
export function getLegacyAnchorMap(course: Course): Record<string, string> {
  const map: Record<string, string> = {};
  for (const lesson of getCourseLessons(course)) for (const id of lesson.legacyIds) map[id] = lesson.href;
  return map;
}

export function countLessons(course: Course): number {
  return getCourseLessons(course).length;
}
