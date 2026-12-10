import type { Metadata } from "next";
import Link from "next/link";
import PracticeRoom from "@/components/linux/PracticeRoom";
import { DRILLS } from "@/lib/linux/drills";
import { CONCEPTS, MISSIONS } from "@/lib/linux/practiceRoom";

export const metadata: Metadata = {
  title: "Practice room — Open-Source Operating Systems",
  description: "Terminal missions that check themselves, exam drills in the CSM 255 style, a keyboard-shortcut trainer and a map of every concept you've covered.",
};

export default function LinuxPracticeRoomPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[1100px] flex-1 space-y-8 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/open-source-os" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">Practice room</h1>
          <p className="max-w-3xl text-body">
            Everything the CSM 255 exam covers, in one place: {MISSIONS.length} terminal missions that use every command and its options,{" "}
            {DRILLS.length} exam-style questions (multiple choice and fill in the blank) on open source, commands, user management, the
            file structure, permissions and the kernel, and a keyboard-shortcut trainer. The coverage map tracks all {CONCEPTS.length}{" "}
            concepts, so you can see what is left. Your progress is saved in this browser.
          </p>
        </div>
        <PracticeRoom />
      </main>
    </div>
  );
}
