// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-3).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import CentralTendencyCalculator from "@/components/statistics/CentralTendencyCalculator";
import { part3WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <CentralTendencyCalculator />
      <WorkedProblemsList problems={part3WorkedProblems} />
    </div>
  );
}
