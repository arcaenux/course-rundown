import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every IT — Networking Fundamentals practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 IT \u2014 Networking Fundamentals",
  description: "Interactive practice for CSM 152: Concept quiz, CSM 152 practice bank, CSM 152 group assignment.",
  image: "/og/networking/practice",
  alt: "IT \u2014 Networking Fundamentals practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
