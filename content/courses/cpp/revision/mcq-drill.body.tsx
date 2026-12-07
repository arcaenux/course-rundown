// Lesson body migrated from the CS1 page app/cpp/page.tsx (section #part-8).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity from "@/components/lesson/Activity";
import MCQDrill from "@/components/drills/MCQDrill";
import { mcqBank } from "@/lib/mcqBank";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <p className="text-sm text-secondary">
        {mcqBank.length} questions covering core C++/OOP mechanics plus the computer
        science ideas — complexity, memory, concurrency, compilation — that C++ makes
        concrete.
      </p>
      <Activity>
        <MCQDrill questions={mcqBank} />
      </Activity>
    </div>
  );
}
