import Link from "next/link";
import CourseIcon from "./CourseIcon";
import CourseProgress from "./CourseProgress";
import type { Course } from "@/lib/content/manifest";

export type CourseCardData = {
  slug: string;
  title: string;
  code?: string;
  tagline: string;
  description?: string;
  icon: Course["icon"];
  lessonIds: string[];
  practiceCount: number;
};

/** One course: tinted icon tile, title, counts and this browser's progress. The whole card is a link. */
export default function CourseCard({ course }: { course: CourseCardData }) {
  const lessons = course.lessonIds.length;
  return (
    <article className="group relative flex flex-col rounded-[var(--radius-lg)] border border-card-border bg-card p-5 shadow-[var(--shadow-sm)] transition-[box-shadow,transform,border-color] focus-within:border-accent hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <span data-tint={course.icon} className="course-tile flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)]">
          <CourseIcon name={course.icon} size={24} />
        </span>
        {course.code && (
          <span className="rounded-full border border-card-border px-2.5 py-1 font-mono text-[11px] font-medium text-secondary">{course.code}</span>
        )}
      </div>
      <h3 className="text-lg font-semibold leading-snug text-heading">
        {/* The whole card is clickable through this link's stretched ::after. */}
        <Link href={`/courses/${course.slug}`} className="after:absolute after:inset-0 after:rounded-[var(--radius-lg)]">
          {course.title}
        </Link>
      </h3>
      <p className="mt-1 text-sm text-secondary">{course.tagline}</p>
      {course.description && <p className="mt-3 flex-1 text-sm leading-relaxed text-body">{course.description}</p>}
      <div className="mt-auto space-y-3 pt-5">
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-secondary">
          <span>
            {lessons} lesson{lessons === 1 ? "" : "s"}
          </span>
          {course.practiceCount > 0 && (
            <span>
              {course.practiceCount} practice tool{course.practiceCount === 1 ? "" : "s"}
            </span>
          )}
        </p>
        {lessons > 0 && <CourseProgress lessonIds={course.lessonIds} compact />}
      </div>
    </article>
  );
}
