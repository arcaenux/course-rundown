import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every Introductory Electronics practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 Introductory Electronics",
  description: "Interactive practice for CSM 251: Past questions, Midsem & test questions.",
  image: "/og/electronics/practice",
  alt: "Introductory Electronics practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
