import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every Linear and Numerical Algebra practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 Linear and Numerical Algebra",
  description: "Interactive practice for CSM 273: drills, animated step-by-step solutions, and coverage tracking.",
  image: "/og/linear-algebra/practice",
  alt: "Linear and Numerical Algebra practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
