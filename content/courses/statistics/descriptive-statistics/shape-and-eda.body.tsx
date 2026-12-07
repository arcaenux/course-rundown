// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-6).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblemsList from "@/components/statistics/WorkedProblemsList";
import SkewnessCalculator from "@/components/statistics/SkewnessCalculator";
import BoxplotBuilder from "@/components/statistics/BoxplotBuilder";
import ShapeGraphs from "@/components/statistics/ShapeGraphs";
import { part6WorkedProblems } from "@/lib/statistics/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <ShapeGraphs />
      <SkewnessCalculator />
      <BoxplotBuilder />
      <WorkedProblemsList problems={part6WorkedProblems} />
    </div>
  );
}
