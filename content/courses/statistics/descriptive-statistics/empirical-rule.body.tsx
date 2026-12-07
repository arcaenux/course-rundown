// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-7).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import EmpiricalRuleExplorer from "@/components/statistics/EmpiricalRuleExplorer";
import { part7WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <EmpiricalRuleExplorer />
      <WorkedProblemsList problems={part7WorkedProblems} />
    </div>
  );
}
