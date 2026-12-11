import "katex/dist/katex.min.css";
import { shareMetadata } from "@/lib/share";
import type { Metadata } from "next";
import Link from "next/link";
import type { ComponentType } from "react";
import Breadcrumbs from "@/components/lesson/Breadcrumbs";
import CourseSidebar from "@/components/lesson/CourseSidebar";
import TableOfContents from "@/components/lesson/TableOfContents";
import PrevNext from "@/components/lesson/PrevNext";
import ReadingProgress from "@/components/lesson/ReadingProgress";
import MarkComplete from "@/components/lesson/MarkComplete";
import Badge from "@/components/ui/Badge";
import { getAdjacentLessons, getLesson, getLessonById } from "@/lib/content/manifest";

// Shared layout for every lesson page. Each lesson gets its own tiny generated
// route file (see scripts/build-content.mjs) that imports its MDX statically,
// so a lesson only downloads the components it actually uses.

function find(id: string) {
  const [course, module, lesson] = id.split("/");
  const found = getLesson(course, module, lesson);
  if (!found) throw new Error(`Unknown lesson id "${id}" — re-run npm run content`);
  return found;
}

export function lessonMetadata(id: string): Metadata {
  const found = find(id);
  return {
    title: `${found.lesson.title} — ${found.course.title}`,
    description: found.lesson.summary,
    ...shareMetadata({
      title: found.lesson.title,
      description: found.lesson.summary,
      image: `/og/${found.lesson.id}`,
      alt: `${found.lesson.title}: a lesson in ${found.course.title}`,
      type: "article",
    }),
  };
}

export default function LessonPage({ id, Content: LessonContent }: { id: string; Content: ComponentType }) {
  const { course, module, lesson } = find(id);

  const { previous, next } = getAdjacentLessons(course, lesson.id);
  const prerequisites = lesson.prerequisites.map(getLessonById).filter((l) => l !== undefined);
  const sidebarModules = course.modules
    .filter((m) => m.lessons.length > 0)
    .map((m) => ({ slug: m.slug, title: m.title, lessons: m.lessons.map((l) => ({ id: l.id, href: l.href, title: l.title })) }));

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
      <ReadingProgress targetId="lesson-article" />
      <CourseSidebar courseTitle={course.title} courseHref={`/courses/${course.slug}`} modules={sidebarModules} currentId={lesson.id} />

      <main id="main-content" className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-[1080px] gap-10">
          <article id="lesson-article" className="min-w-0 flex-1 space-y-8">
            <header className="space-y-4">
              <Breadcrumbs
                items={[
                  { label: "Courses", href: "/courses" },
                  { label: course.title, href: `/courses/${course.slug}` },
                  { label: module.title, href: `/courses/${course.slug}` },
                  { label: lesson.title },
                ]}
              />
              <h1 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">{lesson.title}</h1>
              <p className="max-w-3xl text-lg leading-relaxed text-body">{lesson.summary}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent">⏱ {lesson.estimatedMinutes} min</Badge>
                {lesson.tags.map((t) => (
                  <Badge key={t}>{t}</Badge>
                ))}
              </div>

              <section aria-labelledby="objectives-heading" className="rounded-[var(--radius-md)] border border-card-border bg-muted px-5 py-4">
                <h2 id="objectives-heading" className="text-sm font-semibold uppercase tracking-wide text-secondary">
                  By the end of this lesson you can
                </h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.98rem] text-body">
                  {lesson.objectives.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
                {prerequisites.length > 0 && (
                  <p className="mt-3 text-sm text-secondary">
                    Before this, read:{" "}
                    {prerequisites.map((pre, i) => (
                      <span key={pre.id}>
                        {i > 0 && ", "}
                        <Link href={pre.href} className="text-accent underline underline-offset-2">
                          {pre.title}
                        </Link>
                      </span>
                    ))}
                  </p>
                )}
                {lesson.sourceSlides.length > 0 && (
                  <p className="mt-2 text-xs text-secondary">Based on the lecture slides: {lesson.sourceSlides.join(", ")}</p>
                )}
              </section>
            </header>

            <div className="prose-lesson">
              <LessonContent />
            </div>

            <MarkComplete lessonId={lesson.id} courseSlug={course.slug} />
            <PrevNext
              previous={previous && { href: previous.href, title: previous.title }}
              next={next && { href: next.href, title: next.title }}
            />
          </article>

          <aside className="hidden w-56 shrink-0 xl:block" aria-label="Table of contents">
            <div className="sticky top-[calc(var(--header-height)+2rem)] max-h-[calc(100vh-var(--header-height)-4rem)] overflow-y-auto">
              <TableOfContents headings={lesson.headings} />
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
