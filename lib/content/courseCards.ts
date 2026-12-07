import { getCourseLessons, getCourses, type Course } from "./manifest";
import type { CourseCardData } from "@/components/course/CourseCard";

/** The small slice of a course that course cards need (keeps the full manifest out of client bundles). */
export function toCourseCard(course: Course, withDescription = true): CourseCardData {
  return {
    slug: course.slug,
    title: course.title,
    code: course.code,
    tagline: course.tagline,
    description: withDescription ? course.description : undefined,
    icon: course.icon,
    lessonIds: getCourseLessons(course).map((l) => l.id),
    practiceCount: course.practice.length,
  };
}

export function getCourseCards(withDescription = true) {
  return getCourses().map((c) => toCourseCard(c, withDescription));
}
