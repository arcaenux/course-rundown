import { ImageResponse } from "next/og";
import CourseIcon from "@/components/course/CourseIcon";
import { CourseShareCard, SHARE_SIZE, SHARE_TINTS, shareFonts } from "@/components/brand/ShareCard";
import { getCourse, getCourseLessons, getCourses } from "@/lib/content/manifest";

// Each course gets its own preview card, in its own colour, when its link is shared.
export const alt = "Course overview on Course Rundown";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getCourses().map((c) => ({ course: c.slug }));
}

export default async function Image({ params }: { params: Promise<{ course: string }> }) {
  const course = getCourse((await params).course);
  const fonts = await shareFonts();
  if (!course) return new ImageResponse(<div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: "#1c1a17" }} />, { ...size, fonts });
  return new ImageResponse(
    <CourseShareCard
      code={course.code}
      title={course.title}
      tagline={course.tagline}
      tint={SHARE_TINTS[course.icon] ?? "#a5b4fc"}
      icon={<CourseIcon name={course.icon} size={44} />}
      lessons={getCourseLessons(course).length}
      modules={course.modules.filter((m) => m.lessons.length > 0).length}
      practice={course.practice.length}
    />,
    { ...size, fonts }
  );
}
