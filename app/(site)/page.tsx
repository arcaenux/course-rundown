import Link from "next/link";
import CourseCard from "@/components/course/CourseCard";
import Details from "@/components/ui/Details";
import { buttonClasses } from "@/components/ui/Button";
import { cardClasses } from "@/components/ui/Card";
import { countLessons, getCourses } from "@/lib/content/manifest";
import { totalQuestionCount } from "@/lib/questionCount";

const features = [
  {
    icon: "calculator",
    title: "Real, live calculators",
    description:
      "Every formula is a calculator you can run on your own numbers — not a static definition to memorise and hope you applied correctly.",
  },
  {
    icon: "book",
    title: "Built from real lectures",
    description: "Lessons and worked problems come from the actual course slides and past questions, then get checked so the numbers you study are right.",
  },
  {
    icon: "clock",
    title: "Timed practice, real pressure",
    description: "Configurable, topic-filtered exams with a real timer and a full review afterwards — so exam day isn't the first time you're under the clock.",
  },
] as const;

const faqs = [
  { q: "Is this actually free?", a: "Yes. It's a student project, not a product — no accounts, no paywalls, no ads. Pick a course and start." },
  {
    q: "How accurate are the calculators and answers?",
    a: "Every calculator's default output and every worked answer is checked against the lecture material or by hand before it ships. If something looks off, use the feedback form on any course page.",
  },
  { q: "Do I need to sign up?", a: "No. Your lesson progress is saved locally in your own browser." },
];

function FeatureIcon({ name }: { name: (typeof features)[number]["icon"] }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (name === "calculator")
    return (
      <svg {...common}>
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <line x1="8" y1="6" x2="16" y2="6" />
        <path d="M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15v2M8 18h4" />
      </svg>
    );
  if (name === "book")
    return (
      <svg {...common}>
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
      </svg>
    );
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 16 14" />
    </svg>
  );
}

export default function Home() {
  const courses = getCourses();
  const lessonTotal = courses.reduce((n, c) => n + countLessons(c), 0);
  const newest = courses.find((c) => c.slug === "electronics");

  return (
    <main id="main-content" className="flex-1">
      {/* Hero */}
      <section className="mx-auto grid w-full max-w-[1280px] grid-cols-[minmax(0,1fr)] gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:px-8">
        <div className="space-y-6">
          <p className="inline-block rounded-full border border-card-border bg-muted px-4 py-1.5 text-xs font-semibold text-secondary">
            Made by students, for students
          </p>
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-heading sm:text-5xl">
            Stop re-reading notes.
            <br />
            Start solving problems.
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-body">
            Course Rundown turns lecture slides into lessons you can actually practise on: step-by-step explanations, live calculators
            for every formula, simulators you can poke at, and past-exam questions with a real score tracker.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link href="/courses" className={buttonClasses("primary", "lg")}>
              Browse courses
            </Link>
            <a href="#how-it-works" className="font-medium text-accent underline-offset-4 hover:underline">
              See how it works →
            </a>
          </div>
        </div>

        {/* Decorative preview of the quiz UI (hidden from screen readers) */}
        <div aria-hidden="true" className={`${cardClasses} overflow-hidden shadow-[var(--shadow-lg)]`}>
          <div className="flex items-center gap-1.5 border-b border-card-border bg-muted px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-error" />
            <span className="h-2.5 w-2.5 rounded-full bg-accent-warm" />
            <span className="h-2.5 w-2.5 rounded-full bg-success" />
            <span className="ml-3 font-mono text-xs text-secondary">course-rundown/statistics</span>
          </div>
          <div className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-secondary">Question 7 of 20</span>
              <span className="font-mono text-xs text-accent">⏱ 12:48</span>
            </div>
            <p className="text-sm font-medium leading-relaxed text-heading">Sample variance divides the sum of squared deviations by:</p>
            <div className="space-y-2 text-sm">
              <div className="rounded-[var(--radius-md)] border-2 border-success bg-success-bg px-4 py-2.5 font-medium text-heading">n − 1 ✓</div>
              <div className="rounded-[var(--radius-md)] border border-card-border px-4 py-2.5 text-body">n</div>
              <div className="rounded-[var(--radius-md)] border border-card-border px-4 py-2.5 text-body">n + 1</div>
            </div>
            <div className="flex items-center justify-between border-t border-card-border pt-2">
              <span className="text-xs text-secondary">Score</span>
              <span className="text-sm font-bold text-heading">6 / 6 correct</span>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" aria-labelledby="how-heading" className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <h2 id="how-heading" className="sr-only">
          How it works
        </h2>
        <ul className="grid gap-8 sm:grid-cols-3">
          {features.map((f) => (
            <li key={f.title} className="space-y-2.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-accent-bg text-accent">
                <FeatureIcon name={f.icon} />
              </span>
              <h3 className="text-base font-semibold text-heading">{f.title}</h3>
              <p className="text-sm leading-relaxed text-secondary">{f.description}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Highlights */}
      <section aria-label="Highlights" className="mx-auto grid w-full max-w-[1280px] gap-4 px-4 py-14 sm:grid-cols-4 sm:px-6 lg:px-8">
        {newest && (
          <Link
            href={`/courses/${newest.slug}`}
            className="flex flex-col justify-between rounded-[var(--radius-lg)] bg-heading p-6 text-page transition-opacity hover:opacity-90 sm:col-span-2"
          >
            <div>
              <span className="mb-3 inline-block rounded-full bg-page/15 px-3 py-1 text-xs font-semibold">New course</span>
              <h3 className="mb-1.5 text-xl font-semibold">{newest.title}</h3>
              <p className="max-w-sm text-sm opacity-90">{newest.tagline}: semiconductors, the p–n junction, diode models and rectifiers.</p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium">Start learning →</span>
          </Link>
        )}
        <div className={`${cardClasses} flex flex-col justify-center p-6`}>
          <p className="text-4xl font-bold text-heading">{lessonTotal}</p>
          <p className="mt-1 text-sm text-secondary">interactive lessons</p>
        </div>
        <div className={`${cardClasses} flex flex-col justify-center p-6`}>
          <p className="text-4xl font-bold text-heading">{totalQuestionCount.toLocaleString("en-GB")}</p>
          <p className="mt-1 text-sm text-secondary">practice and past-exam questions</p>
        </div>
      </section>

      {/* Courses */}
      <section id="courses" aria-labelledby="courses-heading" className="mx-auto w-full max-w-[1280px] space-y-6 px-4 pb-16 sm:px-6 lg:px-8">
        <div className="space-y-2">
          <h2 id="courses-heading" className="text-2xl font-semibold text-heading sm:text-3xl">
            Pick a course
          </h2>
          <p className="max-w-2xl text-body">Same approach everywhere: the idea, a worked example, the common mistake, and something to try yourself.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => (
            <CourseCard key={c.slug} course={c} />
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <h2 id="faq-heading" className="mb-6 text-2xl font-semibold text-heading sm:text-3xl">
          Questions
        </h2>
        <div className="max-w-2xl space-y-3">
          {faqs.map((item) => (
            <Details key={item.q} summary={item.q}>
              <p>{item.a}</p>
            </Details>
          ))}
        </div>
      </section>

      {/* Closing call to action */}
      <section className="mx-auto w-full max-w-[1280px] px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-card-border bg-muted px-8 py-12 text-center">
          <h2 className="text-2xl font-semibold text-heading sm:text-3xl">Your exam doesn’t care that you’re tired. Neither does this.</h2>
          <p className="mx-auto max-w-lg text-body">Pick a course, run a calculator on your own numbers, and see where you actually stand.</p>
          <Link href="/courses" className={buttonClasses("primary", "lg")}>
            Start practising
          </Link>
        </div>
      </section>
    </main>
  );
}
