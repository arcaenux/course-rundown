// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-7).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import InductionProofBuilder from "@/components/discreteMaths/InductionProofBuilder";
import RecursionCallStackSimulator from "@/components/discreteMaths/RecursionCallStackSimulator";
import MergeSortSimulator from "@/components/discreteMaths/MergeSortSimulator";
import { part7WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <InductionProofBuilder />
      <RecursionCallStackSimulator />
      <MergeSortSimulator />
      <WorkedProblems problems={part7WorkedProblems} />
    </div>
  );
}
