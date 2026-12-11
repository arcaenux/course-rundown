import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every Object-Oriented Programming with Java practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 Object-Oriented Programming with Java",
  description: "Interactive practice for CSM 281: Past questions.",
  image: "/og/java/practice",
  alt: "Object-Oriented Programming with Java practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
