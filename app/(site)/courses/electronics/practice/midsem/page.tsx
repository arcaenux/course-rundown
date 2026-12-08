import type { Metadata } from "next";
import Link from "next/link";
import EconsPassRoom from "@/components/econs/EconsPassRoom";
import Details from "@/components/ui/Details";
import {
  ELECTRONICS_MIDSEM_OMITTED,
  ELECTRONICS_MIDSEM_TOPICS,
  electronicsMidsemQuestions,
  electronicsWrittenQuestions,
} from "@/lib/electronics/midsemQuestions";

export const metadata: Metadata = {
  title: "Midsem & test questions — Introductory Electronics",
  description: "CSM 251 midsem, test and assignment questions: multiple choice with explanations, plus written questions with model answers.",
};

export default function ElectronicsMidsemPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[900px] flex-1 space-y-8 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/electronics" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">Electronics midsem &amp; test questions</h1>
          <p className="max-w-2xl text-body">
            Questions from CSM 251 midsems, tests and assignments that aren&apos;t already in the{" "}
            <Link href="/courses/electronics/practice/passco" className="text-accent underline underline-offset-4">
              end-of-semester past paper
            </Link>
            : {electronicsMidsemQuestions.length} multiple-choice questions, then {electronicsWrittenQuestions.length} written questions
            with model answers. Every answer was worked out independently; where a circled answer on the photos is wrong, the
            question says so once you answer it.
          </p>
        </div>

        <section aria-labelledby="mcq-heading" className="space-y-4">
          <h2 id="mcq-heading" className="text-xl font-semibold text-heading">
            Multiple choice
          </h2>
          <EconsPassRoom bank={electronicsMidsemQuestions} sections={ELECTRONICS_MIDSEM_TOPICS} />
        </section>

        <section aria-labelledby="written-heading" className="space-y-4">
          <h2 id="written-heading" className="text-xl font-semibold text-heading">
            Written questions
          </h2>
          <p className="text-sm text-secondary">Try each one on paper first, then open the model answer.</p>
          <ol className="space-y-4">
            {electronicsWrittenQuestions.map((w, i) => (
              <li key={w.id} className="space-y-3 rounded-[var(--radius-lg)] border border-card-border bg-card p-5">
                <h3 className="text-base font-semibold text-heading">
                  {i + 1}. {w.title}
                </h3>
                <p className="text-body">{w.question}</p>
                <Details summary="Show the model answer">
                  {w.answer.map((line, j) => (
                    <p key={j}>{line}</p>
                  ))}
                </Details>
              </li>
            ))}
          </ol>
        </section>

        <details className="rounded-[var(--radius-lg)] border border-card-border bg-card p-5 text-sm">
          <summary className="cursor-pointer font-medium text-heading">What from the photos isn&apos;t here</summary>
          <ul className="mt-3 space-y-2 text-body">
            {ELECTRONICS_MIDSEM_OMITTED.map((o) => (
              <li key={o.what}>
                <span className="font-semibold text-heading">{o.what}.</span> {o.reason}
              </li>
            ))}
          </ul>
        </details>
      </main>
    </div>
  );
}
