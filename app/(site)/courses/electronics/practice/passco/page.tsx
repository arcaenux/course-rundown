import type { Metadata } from "next";
import Link from "next/link";
import EconsPassRoom from "@/components/econs/EconsPassRoom";
import {
  ELECTRONICS_PAST_PAPER_OMITTED,
  ELECTRONICS_PAST_TOPICS,
  electronicsPastPaper,
} from "@/lib/electronics/pastPaper";

export const metadata: Metadata = {
  title: "Past questions — Introductory Electronics",
  description: "A full CSM 251 end-of-semester past paper as an interactive quiz, with every answer worked out and explained.",
};

export default function ElectronicsPastQuestionsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[900px] flex-1 space-y-6 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/electronics" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">Electronics past questions</h1>
          <p className="max-w-2xl text-body">
            {electronicsPastPaper.length} questions from one CSM 251 end-of-first-semester paper (multiple choice, F. K. Ampong):
            semiconductors, the p–n junction, diodes and diode circuits, BJTs, and the power supply. Circuit figures are
            described in words. Every answer was worked out independently; where the handwritten key on the circulated copy
            disagrees, the question tells you why once you answer it.
          </p>
          <p className="max-w-2xl text-sm text-secondary">
            The BJT questions (37–74) go beyond the lessons here, which stop at diode applications.
          </p>
        </div>

        <EconsPassRoom bank={electronicsPastPaper} sections={ELECTRONICS_PAST_TOPICS} />

        <details className="rounded-[var(--radius-lg)] border border-card-border bg-card p-5 text-sm">
          <summary className="cursor-pointer font-medium text-heading">
            {ELECTRONICS_PAST_PAPER_OMITTED.length} questions from the paper are left out
          </summary>
          <ul className="mt-3 space-y-2 text-body">
            {ELECTRONICS_PAST_PAPER_OMITTED.map((o) => (
              <li key={o.number}>
                <span className="font-semibold text-heading">Q{o.number}.</span> {o.reason}
              </li>
            ))}
          </ul>
        </details>
      </main>
    </div>
  );
}
