// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-1).
// The interactive parts are unchanged; only the surrounding layout moved.
import TruthTableSimulator from "@/components/discreteMaths/TruthTableSimulator";
import LogicCircuitSimulator from "@/components/discreteMaths/LogicCircuitSimulator";
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import { part1WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <TruthTableSimulator />
      <LogicCircuitSimulator />
      <WorkedProblems problems={part1WorkedProblems} />
    </div>
  );
}
