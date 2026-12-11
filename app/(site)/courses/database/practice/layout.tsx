import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every Database Concepts and Technologies I practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 Database Concepts and Technologies I",
  description: "Interactive practice for CSM 297: Practice room, Midsem questions (2026).",
  image: "/og/database/practice",
  alt: "Database Concepts and Technologies I practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
