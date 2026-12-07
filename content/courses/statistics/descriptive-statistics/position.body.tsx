// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-5).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import QuartilePercentileFinder from "@/components/statistics/QuartilePercentileFinder";
import { part5WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <QuartilePercentileFinder />
      <WorkedProblemsList problems={part5WorkedProblems} />
    </div>
  );
}
