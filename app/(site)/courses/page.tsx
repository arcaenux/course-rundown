import type { Metadata } from "next";
import CourseCard from "@/components/course/CourseCard";
import PageHeader from "@/components/layout/PageHeader";
import Breadcrumbs from "@/components/lesson/Breadcrumbs";
import { getCourseCards } from "@/lib/content/courseCards";

export const metadata: Metadata = {
  title: "Courses",
  description: "Every course on Course Rundown, with interactive lessons and past-exam practice.",
};

export default function CoursesPage() {
  const courses = getCourseCards();
  return (
    <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Courses" }]} />
      <PageHeader title="Courses">
        Pick a course to see its modules and lessons. Each lesson takes 15–45 minutes and ends with something to try yourself.
      </PageHeader>
      <section aria-label="All courses" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {courses.map((c) => (
          <CourseCard key={c.slug} course={c} />
        ))}
      </section>
    </main>
  );
}
