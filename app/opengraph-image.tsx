import { ImageResponse } from "next/og";
import { SHARE_SIZE, SiteShareCard, shareFonts } from "@/components/brand/ShareCard";
import { getAllLessons, getCourses } from "@/lib/content/manifest";

// The preview image shown when a link to the site is shared (WhatsApp, X, Facebook, Slack…).
export const alt = "Course Rundown: interactive lessons, animated diagrams and past questions";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const courses = getCourses().map((c) => ({ code: c.code, title: c.title }));
  return new ImageResponse(<SiteShareCard courses={courses} lessons={getAllLessons().length} />, { ...size, fonts: await shareFonts() });
}
