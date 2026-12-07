import Link from "next/link";
import CourseIcon from "./CourseIcon";
import CourseProgress from "./CourseProgress";
import { countLessons, getCourseLessons, type Course } from "@/lib/content/manifest";

export default function CourseCard({ course }: { course: Course }) {
  const lessons = countLessons(course);
  return (
    <article className="group relative flex flex-col rounded-[var(--radius-lg)] border border-card-border bg-card p-5 shadow-[var(--shadow-sm)] transition-[box-shadow,border-color] focus-within:border-accent hover:border-accent hover:shadow-[var(--shadow-md)] sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-accent-bg text-accent">
          <CourseIcon name={course.icon} size={22} />
        </span>
        <div className="min-w-0">
          {course.code && <p className="text-xs font-semibold uppercase tracking-wide text-secondary">{course.code}</p>}
          <p className="text-xs text-secondary">{course.tagline}</p>
        </div>
      </div>
      <h3 className="text-lg font-semibold text-heading">
        {/* The whole card is clickable through this link's stretched ::after. */}
        <Link href={`/courses/${course.slug}`} className="after:absolute after:inset-0 after:rounded-[var(--radius-lg)] group-hover:text-accent">
          {course.title}
        </Link>
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-body">{course.description}</p>
      <div className="mt-5 space-y-2">
        <p className="text-xs text-secondary">
          {lessons} lesson{lessons === 1 ? "" : "s"}
          {course.practice.length > 0 && ` · ${course.practice.length} practice tool${course.practice.length === 1 ? "" : "s"}`}
        </p>
        {lessons > 0 && <CourseProgress lessonIds={getCourseLessons(course).map((l) => l.id)} compact />}
      </div>
    </article>
  );
}
