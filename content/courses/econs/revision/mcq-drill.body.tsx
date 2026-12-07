// Lesson body migrated from the CS1 page app/econs/page.tsx (section #e-part-13).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity from "@/components/lesson/Activity";
import MCQDrill from "@/components/drills/MCQDrill";
import { econsMcqBank } from "@/lib/econs/mcqBank";
import { econsPasscoBank } from "@/lib/econs/passcoBank";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <p className="text-sm text-secondary">
        A quick spot-check across every part of this room, plus a set connecting each
        concept straight to its computer science application — for full timed practice, use
        the {econsPasscoBank.length}-question Passco Quiz above.
      </p>
      <Activity>
        <MCQDrill questions={econsMcqBank} />
      </Activity>
    </div>
  );
}
