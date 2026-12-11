import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every Economics II: Macroeconomics practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 Economics II: Macroeconomics",
  description: "Interactive practice for ECON 152: Exam room, Passco quiz, Simulation lab.",
  image: "/og/econs/practice",
  alt: "Economics II: Macroeconomics practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
