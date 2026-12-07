import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/lesson/Breadcrumbs";
import PageHeader from "@/components/layout/PageHeader";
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
  return { title: course.title, description: course.description };
}

export default async function CoursePage({ params }: PageProps<"/courses/[course]">) {
  const course = getCourse((await params).course);
  if (!course) notFound();
  const lessons = getCourseLessons(course);
  const modulesWithLessons = course.modules.filter((m) => m.lessons.length > 0);

  return (
    <main id="main-content" className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <LegacyHashRedirect map={getLegacyAnchorMap(course)} />
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Courses", href: "/courses" }, { label: course.title }]} />

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-10">
          <PageHeader eyebrow={course.code ?? course.tagline} title={course.title}>
            {course.description}
          </PageHeader>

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
                      className="block rounded-[var(--radius-md)] border border-card-border bg-card p-4 transition-colors hover:border-accent"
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
