import type { Metadata } from "next";
import Link from "next/link";
import EconsPassRoom from "@/components/econs/EconsPassRoom";
import { LINUX_PAST_OMITTED, LINUX_PAST_TOPICS, linuxPastPaper } from "@/lib/linux/pastPaper";

export const metadata: Metadata = {
  title: "Past questions — Open-Source Operating Systems",
  description: "Multiple-choice questions from older Linux papers, as a quiz with every answer explained.",
};

export default function LinuxPastQuestionsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[900px] flex-1 space-y-8 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/open-source-os" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">Linux past questions</h1>
          <p className="max-w-2xl text-body">
            {linuxPastPaper.length} multiple-choice questions from older Linux papers, read from photos of the printed pages. There was no
            answer key: every answer was worked out independently and checked against current Ubuntu documentation. Where a question had to
            be partly reconstructed, or describes an older Ubuntu release, a note says so.
          </p>
        </div>

        <EconsPassRoom bank={linuxPastPaper} sections={LINUX_PAST_TOPICS} />

        <details className="rounded-[var(--radius-lg)] border border-card-border bg-card p-5 text-sm">
          <summary className="cursor-pointer font-medium text-heading">What from the photos isn&apos;t here</summary>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-body">
            {LINUX_PAST_OMITTED.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </details>
      </main>
    </div>
  );
}
