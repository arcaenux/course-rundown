import type { Metadata } from "next";

/**
 * Share (link-preview) metadata for pages that set their own openGraph. In Next.js a page's
 * `openGraph` replaces its parent's completely, so it must repeat the image, site name and locale
 * or WhatsApp, X and others show a bare link. Images come from app/og/[course]/[...rest]/route.tsx.
 */
export function shareMetadata({ title, description, image, alt, type = "website" }: { title: string; description: string; image: string; alt: string; type?: "website" | "article" }): Pick<Metadata, "openGraph" | "twitter"> {
  const images = [{ url: image, width: 1200, height: 630, alt, type: "image/png" }];
  return {
    openGraph: { type, siteName: "Course Rundown", locale: "en_GB", title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
