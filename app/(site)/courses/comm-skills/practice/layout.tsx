import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every Communication Skills practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 Communication Skills",
  description: "Interactive practice for ENGL 158: Exam prep room.",
  image: "/og/comm-skills/practice",
  alt: "Communication Skills practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
