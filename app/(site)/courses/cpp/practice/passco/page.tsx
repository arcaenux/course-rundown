import Link from "next/link";
import PasscoCheatsheet from "@/components/passco/PasscoCheatsheet";
import { passcoBank } from "@/lib/passcoBank";

export default function CppPasscoPage() {
  return (
    <div className="flex flex-col flex-1">
      <main id="main-content" className="flex-1 mx-auto w-full max-w-[900px] px-4 sm:px-8 py-8 space-y-6">
        <div className="space-y-2">
          <Link href="/courses/cpp" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">Passco Cheatsheet</h1>
          <p className="text-body max-w-2xl">
            {passcoBank.length} real past-exam-style questions with correct answers and short
            explanations, straight from a C++ past-questions booklet, presented in the same
            order as the source material. Pick an answer to see if you&apos;re right.
          </p>
        </div>
        <PasscoCheatsheet questions={passcoBank} />
      </main>
    </div>
  );
}
