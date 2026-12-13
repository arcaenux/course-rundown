import { ImageResponse } from "next/og";
import CourseIcon from "@/components/course/CourseIcon";
import { PageShareCard, SHARE_SIZE, SHARE_TINTS, shareFonts } from "@/components/brand/ShareCard";
import { getCourse, getCourseLessons, getCourses, getLesson } from "@/lib/content/manifest";

// Link-preview cards for every lesson (/og/<course>/<module>/<lesson>) and for each course's
// practice pages (/og/<course>/practice). Rendered once at build time.
export const dynamic = "force-static";

// The card font has no maths symbols, so spell the common ones out and drop any others.
const WORDS: Record<string, string> = {
  "∀": "for all",
  "∃": "there exists",
  "¬": "not",
  "∧": "and",
  "∨": "or",
  "≤": "at most",
  "≥": "at least",
  "≠": "is not",
  "∈": "in",
  "ᵀ": "^T",
  "ⁿ": "^n",
  "⁻": "^-",
  "¹": "^1",
  "²": "^2",
  "³": "^3",
};
const plain = (t: string) =>
  t
    .replace(/[\u2200-\u22ff\u00ac\u1d40\u2070-\u207f\u00b9\u00b2\u00b3]/g, (c) => WORDS[c] ?? "")
    .replace(/\s+/g, " ")
    .trim();
export const dynamicParams = false;

export function generateStaticParams() {
  return getCourses().flatMap((c) => [
    ...getCourseLessons(c).map((l) => ({ course: c.slug, rest: l.id.split("/").slice(1) })),
    ...(c.practice.length ? [{ course: c.slug, rest: ["practice"] }] : []),
  ]);
}

export async function GET(_req: Request, { params }: { params: Promise<{ course: string; rest: string[] }> }) {
  const { course: slug, rest } = await params;
  const course = getCourse(slug);
  if (!course) return new Response("Not found", { status: 404 });
  const fonts = await shareFonts();
  const tint = SHARE_TINTS[course.icon] ?? "#a5b4fc";
  const icon = <CourseIcon name={course.icon} size={34} />;

  if (rest.length === 1 && rest[0] === "practice") {
    return new ImageResponse(
      <PageShareCard
        kicker="Practice"
        title={course.practice.map((p) => p.title).join(" · ")}
        summary={`Interactive practice for ${course.code ?? course.title}, with every answer explained.`}
        courseCode={course.code}
        courseTitle={course.title}
        tint={tint}
        icon={icon}
      />,
      { ...SHARE_SIZE, fonts }
    );
  }

  const found = rest.length === 2 ? getLesson(slug, rest[0], rest[1]) : undefined;
  if (!found) return new Response("Not found", { status: 404 });
  const moduleTitle = course.modules.find((m) => m.slug === rest[0])?.title;
  return new ImageResponse(
    <PageShareCard
      kicker={moduleTitle ? `Lesson · ${moduleTitle.length > 34 ? moduleTitle.slice(0, 32) + "…" : moduleTitle}` : "Lesson"}
      title={plain(found.lesson.title)}
      summary={plain(found.lesson.summary)}
      courseCode={course.code}
      courseTitle={course.title}
      tint={tint}
      icon={icon}
    />,
    { ...SHARE_SIZE, fonts }
  );
}
