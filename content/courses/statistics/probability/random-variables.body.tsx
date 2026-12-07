// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-10).
// The interactive parts are unchanged; only the surrounding layout moved.
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import DiscreteRandomVariableCalculator from "@/components/statistics/DiscreteRandomVariableCalculator";
import ContinuousRVExplorer from "@/components/statistics/ContinuousRVExplorer";
import { randomVariablesFundamentalsGroups } from "@/lib/statistics/randomVariablesFundamentals";
import { part11WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={randomVariablesFundamentalsGroups} />
      <DiscreteRandomVariableCalculator />
      <ContinuousRVExplorer />
      <WorkedProblemsList problems={part11WorkedProblems} />
    </div>
  );
}
