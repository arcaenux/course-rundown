// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-4).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import DispersionCalculator from "@/components/statistics/DispersionCalculator";
import { part4WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <DispersionCalculator />
      <WorkedProblemsList problems={part4WorkedProblems} />
    </div>
  );
}
