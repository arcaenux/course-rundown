import type { Metadata } from "next";
import Link from "next/link";
import LinearAlgebraPracticeRoom from "@/components/linearAlgebra/LinearAlgebraPracticeRoom";
import { LA_QUESTIONS, LA_TOPICS } from "@/lib/linearAlgebra/practiceBank";

export const metadata: Metadata = {
  title: "Practice room — Linear and Numerical Algebra",
  description:
    "CSM 273 exam drills with fill-in answers, animated step-by-step solutions, topic filters, saved progress and a coverage map.",
};

export default function LinearAlgebraPracticeRoomPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[1200px] flex-1 space-y-8 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/linear-algebra" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">Practice room</h1>
          <p className="max-w-3xl text-body">
            {LA_QUESTIONS.length} questions across {LA_TOPICS.length} topics, drawn from the CSM 273 slides, the mock exam, the
            past-paper screenshots and the Group 9 decomposition assignment. Answers are editable, every solution plays one reasoned
            step at a time, and your progress and coverage are saved in this browser.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
          <p className="text-body">
            <span className="font-semibold text-heading">Want the calculator trick for a question?</span> The{" "}
            <Link href="/courses/linear-algebra/practice/calculator-lab" className="font-medium text-accent hover:underline">
              fx-991EX calculator lab
            </Link>{" "}
            animates the exact key sequence for elimination, LU, Cholesky, QR, SVD and least squares.
          </p>
        </div>
        <LinearAlgebraPracticeRoom />
      </main>
    </div>
  );
}
