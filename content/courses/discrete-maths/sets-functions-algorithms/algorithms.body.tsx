// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-6).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import SearchAlgorithmSimulator from "@/components/discreteMaths/SearchAlgorithmSimulator";
import SortAlgorithmSimulator from "@/components/discreteMaths/SortAlgorithmSimulator";
import GreedyCoinChangeSimulator from "@/components/discreteMaths/GreedyCoinChangeSimulator";
import BigOGrowthChart from "@/components/discreteMaths/BigOGrowthChart";
import { part6WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <SearchAlgorithmSimulator />
      <SortAlgorithmSimulator />
      <GreedyCoinChangeSimulator />
      <BigOGrowthChart />
      <WorkedProblems problems={part6WorkedProblems} />
    </div>
  );
}
