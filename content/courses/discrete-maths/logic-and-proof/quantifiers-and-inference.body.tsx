// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-2).
// The interactive parts are unchanged; only the surrounding layout moved.
import QuantifierVisualizer from "@/components/discreteMaths/QuantifierVisualizer";
import InferenceBuilder from "@/components/discreteMaths/InferenceBuilder";
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import { part2WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <QuantifierVisualizer />
      <InferenceBuilder />
      <WorkedProblems problems={part2WorkedProblems} />
    </div>
  );
}
