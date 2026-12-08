import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/lesson/Breadcrumbs";
import CourseIcon from "@/components/course/CourseIcon";
import CourseProgress from "@/components/course/CourseProgress";
import ModuleList from "@/components/course/ModuleList";
import LegacyHashRedirect from "@/components/lesson/LegacyHashRedirect";
import EmptyState from "@/components/ui/EmptyState";
import FeedbackForm from "@/components/FeedbackForm";
import { getCourse, getCourseLessons, getCourses, getLegacyAnchorMap } from "@/lib/content/manifest";

export const dynamicParams = false;

export function generateStaticParams() {
  return getCourses().map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/courses/[course]">): Promise<Metadata> {
  const course = getCourse((await params).course);
  if (!course) return {};
  const title = course.code ? `${course.code}: ${course.title}` : course.title;
  // Chat apps clip long previews, so the share text is the tagline plus a short cut of the description.
  const short = course.description.length > 150 ? course.description.slice(0, 147).replace(/\s+\S*$/, "") + "…" : course.description;
  const shareText = `${course.tagline}. ${short}`;
  return {
    title: course.title,
    description: course.description,
    openGraph: { type: "website", siteName: "Course Rundown", title, description: shareText },
    twitter: { card: "summary_large_image", title, description: shareText },
  };
}

export default async function CoursePage({ params }: PageProps<"/courses/[course]">) {
  const course = getCourse((await params).course);
  if (!course) notFound();
  const lessons = getCourseLessons(course);
  const modulesWithLessons = course.modules.filter((m) => m.lessons.length > 0);
  const minutes = lessons.reduce((n, l) => n + l.estimatedMinutes, 0);

  return (
    <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <LegacyHashRedirect map={getLegacyAnchorMap(course)} />
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Courses", href: "/courses" }, { label: course.title }]} />

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-10">
          <header className="relative overflow-hidden rounded-[var(--radius-lg)] border border-card-border bg-card p-6 shadow-[var(--shadow-sm)] sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <span data-tint={course.icon} className="course-tile flex h-14 w-14 shrink-0 items-center justify-center rounded-[var(--radius-md)]">
                <CourseIcon name={course.icon} size={28} />
              </span>
              <div className="min-w-0 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  {course.code ? `${course.code} · ${course.tagline}` : course.tagline}
                </p>
                <h1 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">{course.title}</h1>
                <p className="max-w-3xl text-lg leading-relaxed text-body">{course.description}</p>
                <ul className="flex flex-wrap gap-2 pt-1 text-xs font-medium text-secondary" aria-label="Course at a glance">
                  <li className="rounded-full bg-muted px-3 py-1">
                    {lessons.length} lesson{lessons.length === 1 ? "" : "s"}
                  </li>
                  {modulesWithLessons.length > 0 && (
                    <li className="rounded-full bg-muted px-3 py-1">
                      {modulesWithLessons.length} module{modulesWithLessons.length === 1 ? "" : "s"}
                    </li>
                  )}
                  {minutes > 0 && <li className="rounded-full bg-muted px-3 py-1">about {Math.round(minutes / 60)} h of study</li>}
                  {course.practice.length > 0 && (
                    <li className="rounded-full bg-muted px-3 py-1">
                      {course.practice.length} practice tool{course.practice.length === 1 ? "" : "s"}
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </header>

          <section aria-labelledby="lessons-heading" className="space-y-5">
            <h2 id="lessons-heading" className="text-2xl font-semibold text-heading">
              Lessons
            </h2>
            {modulesWithLessons.length > 0 ? (
              <ModuleList
                modules={modulesWithLessons.map((m) => ({
                  slug: m.slug,
                  title: m.title,
                  lessons: m.lessons.map(({ id, href, title, summary, estimatedMinutes }) => ({ id, href, title, summary, estimatedMinutes })),
                }))}
              />
            ) : (
              <EmptyState title="No lessons in this course yet">
                This course currently has practice material only. Lessons will appear here as they are written — see the README
                for how to add one.
              </EmptyState>
            )}
          </section>
        </div>

        <aside className="space-y-6" aria-label="Course tools">
          {lessons.length > 0 && (
            <CourseProgress
              lessonIds={lessons.map((l) => l.id)}
              courseSlug={course.slug}
              lessons={lessons.map((l) => ({ id: l.id, href: l.href, title: l.title }))}
            />
          )}

          {course.practice.length > 0 && (
            <section aria-labelledby="practice-heading" className="space-y-3">
              <h2 id="practice-heading" className="text-lg font-semibold text-heading">
                Practice
              </h2>
              <ul className="space-y-3">
                {course.practice.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/courses/${course.slug}/practice/${p.slug}`}
                      className="block rounded-[var(--radius-md)] border border-card-border bg-card p-4 transition-[border-color,transform] hover:-translate-y-0.5 hover:border-heading"
                    >
                      <span className="block font-medium text-heading">{p.title} →</span>
                      <span className="mt-1 block text-sm text-body">{p.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="feedback-heading" className="space-y-3">
            <h2 id="feedback-heading" className="text-lg font-semibold text-heading">
              Feedback
            </h2>
            <FeedbackForm />
          </section>
        </aside>
      </div>
    </main>
  );
}
