// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-12).
// The interactive parts are unchanged; only the surrounding layout moved.
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import NormalDistributionCalculator from "@/components/statistics/NormalDistributionCalculator";
import NormalApproxBinomialCalculator from "@/components/statistics/NormalApproxBinomialCalculator";
import SamplingSim from "@/components/statistics/SamplingSim";
import { normalDistributionFundamentalsGroups } from "@/lib/statistics/normalDistributionFundamentals";
import { part13WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={normalDistributionFundamentalsGroups} />
      <NormalDistributionCalculator />
      <SamplingSim />
      <NormalApproxBinomialCalculator />
      <WorkedProblemsList problems={part13WorkedProblems} />
    </div>
  );
}
