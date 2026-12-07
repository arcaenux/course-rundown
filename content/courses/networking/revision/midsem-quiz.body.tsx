// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-15).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity from "@/components/lesson/Activity";
import MCQDrill from "@/components/drills/MCQDrill";
import { midsemBank } from "@/lib/networking/midsemBank";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <p className="text-sm text-secondary">
        All {midsemBank.length} questions from a real KNUST CSM 152 mid-semester exam paper,
        including the full practical subnetting scenario at the end — answer, see it marked
        instantly, then read the explanation.
      </p>
      <Activity>
        <MCQDrill questions={midsemBank} />
      </Activity>
    </div>
  );
}
