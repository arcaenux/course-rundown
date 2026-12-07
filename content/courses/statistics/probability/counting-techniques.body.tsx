// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-9).
// The interactive parts are unchanged; only the surrounding layout moved.
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import PermutationCombinationCalculator from "@/components/statistics/PermutationCombinationCalculator";
import { countingFundamentalsGroups } from "@/lib/statistics/countingFundamentals";
import { part10WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={countingFundamentalsGroups} />
      <PermutationCombinationCalculator />
      <WorkedProblemsList problems={part10WorkedProblems} />
    </div>
  );
}
