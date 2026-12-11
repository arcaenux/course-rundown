import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every Discrete Mathematics practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 Discrete Mathematics",
  description: "Interactive practice for Discrete Mathematics: Quiz room, Passco questions.",
  image: "/og/discrete-maths/practice",
  alt: "Discrete Mathematics practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
