import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every C++ & Object-Oriented Programming practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 C++ & Object-Oriented Programming",
  description: "Interactive practice for C++ & Object-Oriented Programming: Exam room, Passco cheatsheet, Code completion lab.",
  image: "/og/cpp/practice",
  alt: "C++ & Object-Oriented Programming practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
