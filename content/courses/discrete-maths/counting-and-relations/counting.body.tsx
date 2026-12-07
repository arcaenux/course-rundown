// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-8).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import CountingTreeDiagram from "@/components/discreteMaths/CountingTreeDiagram";
import PigeonholeDemo from "@/components/discreteMaths/PigeonholeDemo";
import PermutationCombinationCalculator from "@/components/discreteMaths/PermutationCombinationCalculator";
import { part8WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <CountingTreeDiagram />
      <PigeonholeDemo />
      <PermutationCombinationCalculator />
      <WorkedProblems problems={part8WorkedProblems} />
    </div>
  );
}
