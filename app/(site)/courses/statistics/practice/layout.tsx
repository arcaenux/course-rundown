import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every Statistics practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 Statistics",
  description: "Interactive practice for Statistics: Exam room.",
  image: "/og/statistics/practice",
  alt: "Statistics practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
