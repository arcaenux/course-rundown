// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-2).
// The interactive parts are unchanged; only the surrounding layout moved.
import FrequencyDistributionBuilder from "@/components/statistics/FrequencyDistributionBuilder";
import ChartTypeExplorer from "@/components/statistics/ChartTypeExplorer";
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import { part2WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <FrequencyDistributionBuilder />
      <ChartTypeExplorer />
      <WorkedProblemsList problems={part2WorkedProblems} />
    </div>
  );
}
