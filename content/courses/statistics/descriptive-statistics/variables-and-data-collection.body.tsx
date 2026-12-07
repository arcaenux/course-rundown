// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-1).
// The interactive parts are unchanged; only the surrounding layout moved.
import VariableClassifierGame from "@/components/statistics/VariableClassifierGame";
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import { part1WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <VariableClassifierGame />
      <WorkedProblemsList problems={part1WorkedProblems} />
    </div>
  );
}
