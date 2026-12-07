// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-5).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import FunctionMappingSimulator from "@/components/discreteMaths/FunctionMappingSimulator";
import SequenceRecurrenceStepper from "@/components/discreteMaths/SequenceRecurrenceStepper";
import { part5WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <FunctionMappingSimulator />
      <SequenceRecurrenceStepper />
      <WorkedProblems problems={part5WorkedProblems} />
    </div>
  );
}
