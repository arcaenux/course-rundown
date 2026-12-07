// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-3).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import { part3WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <WorkedProblems problems={part3WorkedProblems} />
    </div>
  );
}
