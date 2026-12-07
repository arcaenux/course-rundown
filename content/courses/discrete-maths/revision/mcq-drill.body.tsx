// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-12).
// The interactive parts are unchanged; only the surrounding layout moved.
import MCQDrill from "@/components/drills/MCQDrill";
import { discreteMathsMcqBank } from "@/lib/discreteMaths/mcqBank";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <MCQDrill questions={discreteMathsMcqBank} />
    </div>
  );
}
