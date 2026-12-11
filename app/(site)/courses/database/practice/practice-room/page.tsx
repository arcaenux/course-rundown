import type { Metadata } from "next";
import Link from "next/link";
import DatabasePracticeRoom from "@/components/database/DatabasePracticeRoom";
import { DB_CONCEPTS, DB_DRILLS, SQL_MISSIONS } from "@/lib/database/practiceRoom";

export const metadata: Metadata = {
  title: "Practice room — Database Concepts and Technologies I",
  description:
    "Exam drills with the 2026 midsem paper, SQL missions checked as you go, guided ER builds, the constraint lab, and the Hospital and Manufacturing ER assignments as extra modules.",
};

export default function DatabasePracticeRoomPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[1200px] flex-1 space-y-8 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/database" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">Practice room</h1>
          <p className="max-w-3xl text-body">
            Everything CSM 297 asks you to do, in one place: {DB_DRILLS.length} exam-style questions (including the 2026 midsem paper),{" "}
            {SQL_MISSIONS.length} SQL missions that check your statements as you run them, ER diagrams you build yourself with guidance, and
            the constraint lab. The Hospital and Manufacturing assignments are extra modules: build each diagram yourself, then compare it with
            the finished, explained model answer. The coverage map tracks all {DB_CONCEPTS.length} concepts. Progress is saved in this browser.
          </p>
        </div>
        <DatabasePracticeRoom />
      </main>
    </div>
  );
}
