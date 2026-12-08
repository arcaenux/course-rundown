import type { Metadata } from "next";
import Link from "next/link";
import FillBlankRoom from "@/components/database/FillBlankRoom";
import { databaseMidsemQuestions } from "@/lib/database/midsemQuestions";

export const metadata: Metadata = {
  title: "Midsem questions (2026) — Database Concepts and Technologies I",
  description: "The CSM 297 2026 mid-semester fill-in-the-blank paper as an interactive quiz, with every answer explained.",
};

export default function DatabaseMidsemPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[900px] flex-1 space-y-6 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/database" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">CSM 297 midsem questions (2026)</h1>
          <p className="max-w-2xl text-body">
            The 2026 mid-semester paper was {databaseMidsemQuestions.length} fill-in-the-blank questions drawn from a pool, so some came up more
            than once; each appears here once. Type your answer in the gap and press Enter. Capitals, spaces and hyphens don&apos;t matter, and
            where more than one word fits the notes, each one is accepted. Every answer was worked out from the course notes and is explained.
          </p>
        </div>
        <FillBlankRoom bank={databaseMidsemQuestions} />
      </main>
    </div>
  );
}
