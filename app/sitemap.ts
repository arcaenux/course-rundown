import { siteUrl } from "@/lib/siteUrl";
import type { MetadataRoute } from "next";
import { getAllLessons, getCourses } from "@/lib/content/manifest";

const base = siteUrl();

export default function sitemap(): MetadataRoute.Sitemap {
  const courses = getCourses();
  return [
    { url: `${base}/`, priority: 1 },
    { url: `${base}/courses`, priority: 0.9 },
    ...courses.map((c) => ({ url: `${base}/courses/${c.slug}`, priority: 0.8 })),
    ...courses.flatMap((c) => c.practice.map((p) => ({ url: `${base}/courses/${c.slug}/practice/${p.slug}`, priority: 0.6 }))),
    ...getAllLessons().map((l) => ({ url: `${base}${l.href}`, priority: 0.7 })),
  ];
}
