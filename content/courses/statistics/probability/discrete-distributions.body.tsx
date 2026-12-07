// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-11).
// The interactive parts are unchanged; only the surrounding layout moved.
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import DistributionExplorer from "@/components/statistics/DistributionExplorer";
import { distributionsFundamentalsGroups } from "@/lib/statistics/distributionsFundamentals";
import { part12WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={distributionsFundamentalsGroups} />
      <DistributionExplorer />
      <WorkedProblemsList problems={part12WorkedProblems} />
    </div>
  );
}
