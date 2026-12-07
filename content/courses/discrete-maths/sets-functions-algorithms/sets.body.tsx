// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-4).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import SetOperationsVenn from "@/components/discreteMaths/SetOperationsVenn";
import { part4WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <SetOperationsVenn />
      <WorkedProblems problems={part4WorkedProblems} />
    </div>
  );
}
