import Dashboard from "@/components/dashboard/Dashboard";
import Details from "@/components/ui/Details";
import { getCourseCards } from "@/lib/content/courseCards";
import { getCourses } from "@/lib/content/manifest";
import type { DashCourse } from "@/lib/dashboard";
import { totalQuestionCount } from "@/lib/questionCount";

const faqs = [
  { q: "Is this actually free?", a: "Yes. It's a student project, not a product: no accounts, no paywalls, no ads. Pick a course and start." },
  {
    q: "How accurate are the calculators and answers?",
    a: "Every calculator's default output and every worked answer is checked against the lecture material or by hand before it ships. If something looks off, use the feedback form on any course page.",
  },
  {
    q: "Where is my progress saved?",
    a: "In this browser only (local storage). Nothing is sent anywhere, so progress doesn't follow you to another device, and clearing site data resets it.",
  },
];

const how = [
  { title: "Learn the idea", text: "Each lesson explains one idea step by step, with a worked example and the common mistake." },
  { title: "Try it live", text: "Formulas are calculators and circuits are simulators: change the numbers and watch what happens." },
  { title: "Test yourself", text: "Practice questions hide their answers until you ask; timed exams and past questions sit on each course." },
];

export default function Home() {
  const courses = getCourses();
  // Only what the dashboard shows goes to the browser, not the whole manifest.
  const dash: DashCourse[] = courses.map((c) => ({
    slug: c.slug,
    title: c.title,
    code: c.code,
    tagline: c.tagline,
    icon: c.icon,
    lessons: c.modules.flatMap((m) =>
      m.lessons.map((l) => ({ id: l.id, href: l.href, title: l.title, moduleTitle: m.title, estimatedMinutes: l.estimatedMinutes }))
    ),
    practice: c.practice.map(({ slug, title }) => ({ slug, title })),
  }));

  return (
    <Dashboard
      courses={dash}
      cards={getCourseCards(false)}
      featuredSlug="electronics"
      questionTotal={totalQuestionCount}
      aside={
        <section aria-labelledby="about-heading" className="mt-12 grid gap-8 border-t border-card-border pt-10 lg:grid-cols-2">
          <div>
            <h2 id="about-heading" className="text-xl font-semibold text-heading">
              How Course Rundown works
            </h2>
            <ol className="mt-5 space-y-4">
              {how.map((h, i) => (
                <li key={h.title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-highlight font-mono text-sm font-semibold text-highlight-contrast">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block font-medium text-heading">{h.title}</span>
                    <span className="block text-sm leading-relaxed text-body">{h.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-heading">Questions</h2>
            <div className="mt-5 space-y-3">
              {faqs.map((item) => (
                <Details key={item.q} summary={item.q}>
                  <p>{item.a}</p>
                </Details>
              ))}
            </div>
          </div>
        </section>
      }
    />
  );
}
