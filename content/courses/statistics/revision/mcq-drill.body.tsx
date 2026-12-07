// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-14).
// The interactive parts are unchanged; only the surrounding layout moved.
import MCQDrill from "@/components/drills/MCQDrill";
import { statisticsMcqBank } from "@/lib/statistics/mcqBank";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <MCQDrill questions={statisticsMcqBank} />
    </div>
  );
}
