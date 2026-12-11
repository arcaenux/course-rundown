import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareMetadata } from "@/lib/share";

// Link previews for every Open-Source Operating Systems practice page.
export const metadata: Metadata = shareMetadata({
  title: "Practice \u00b7 Open-Source Operating Systems",
  description: "Interactive practice for CSM 255: Practice room, Past questions, Lab challenges.",
  image: "/og/open-source-os/practice",
  alt: "Open-Source Operating Systems practice on Course Rundown",
});

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return children;
}
