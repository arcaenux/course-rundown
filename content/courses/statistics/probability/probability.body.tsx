// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-8).
// The interactive parts are unchanged; only the surrounding layout moved.
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import ProbabilityRulesCalculator from "@/components/statistics/ProbabilityRulesCalculator";
import BayesTheoremCalculator from "@/components/statistics/BayesTheoremCalculator";
import { probabilityFundamentalsGroups } from "@/lib/statistics/probabilityFundamentals";
import { part9WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={probabilityFundamentalsGroups} />
      <ProbabilityRulesCalculator />
      <BayesTheoremCalculator />
      <WorkedProblemsList problems={part9WorkedProblems} />
    </div>
  );
}
