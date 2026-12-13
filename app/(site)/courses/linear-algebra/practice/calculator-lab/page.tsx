import type { Metadata } from "next";
import Link from "next/link";
import CalculatorSim from "@/components/linearAlgebra/CalculatorSim";
import { CALC_TRICKS } from "@/lib/linearAlgebra/calculatorTricks";

export const metadata: Metadata = {
  title: "Calculator lab — fx-991EX tricks — Linear and Numerical Algebra",
  description:
    "Watch a Casio fx-991EX ClassWiz solve CSM 273 elimination, determinant, inverse, LU, Cholesky, QR, SVD and least-squares questions key by key.",
};

export default function CalculatorLabPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[1200px] flex-1 space-y-8 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/linear-algebra" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">Calculator lab: fx-991EX tricks</h1>
          <p className="max-w-3xl text-body">
            {CALC_TRICKS.length} scripted walkthroughs on a Casio fx-991EX ClassWiz. Pick a question, then watch the screen and
            keypad as the calculator performs the arithmetic behind Gaussian elimination, determinants, inverses, LU, Cholesky, QR,
            the SVD and least squares. Every step explains the exam trick, not just the answer.
          </p>
        </div>

        <div className="grid gap-3 rounded-2xl border border-card-border bg-card p-4 text-sm text-body sm:grid-cols-3 sm:p-5">
          <p>
            <span className="font-semibold text-heading">1. Choose a question.</span> The chips are grouped by the same topics as
            the practice room.
          </p>
          <p>
            <span className="font-semibold text-heading">2. Play or step.</span> Keys light up as they are pressed; the LCD shows
            the menu, matrix editor or result at each stage.
          </p>
          <p>
            <span className="font-semibold text-heading">3. Copy the trick.</span> Use the transcript to rehearse the exact order,
            and the tip line for the mistake the examiner sees most.
          </p>
        </div>

        <CalculatorSim />

        <section className="space-y-3 rounded-2xl border border-card-border bg-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-heading">What the calculator can and cannot do</h2>
          <div className="grid gap-4 text-sm leading-relaxed text-body sm:grid-cols-2">
            <div className="space-y-2">
              <p className="font-semibold text-heading">It can</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>solve 2×2 to 4×4 simultaneous systems in Equation mode;</li>
                <li>store four matrices, then compute determinants, inverses, transposes and products;</li>
                <li>keep exact fractions with S⇔D, and fit a least-squares line in Statistics mode;</li>
                <li>solve the 2×2 characteristic polynomial that gives SVD singular values.</li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-heading">It cannot</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>show the row operations of Gaussian elimination — you still write those;</li>
                <li>produce an LU, Cholesky or QR factorisation in one key;</li>
                <li>explain why a factorisation exists, or check positive definiteness for you;</li>
                <li>replace the working marks in a “show that” or “use the method” question.</li>
              </ul>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-secondary">
            The safe exam habit: do the method on paper, use the calculator for the arithmetic, and use a second, independent check
            (a determinant, a row of LU, or back-substitution) before you copy the answer.
          </p>
          <p className="text-sm text-secondary">
            Want to try the questions first?{" "}
            <Link href="/courses/linear-algebra/practice/practice-room" className="font-medium text-accent hover:underline">
              Open the practice room
            </Link>
            , then come back to rehearse the key sequence.
          </p>
        </section>
      </main>
    </div>
  );
}
