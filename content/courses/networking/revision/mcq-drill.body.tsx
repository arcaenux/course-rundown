// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-14).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity from "@/components/lesson/Activity";
import MCQDrill from "@/components/drills/MCQDrill";
import { networkingMcqBank } from "@/lib/networking/mcqBank";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <p className="text-sm text-secondary">
        {networkingMcqBank.length} questions: network components, topologies, scalability,
        design justification, security & Internet safety, subnetting and protocol mechanics,
        plus a set connecting each concept straight to its computer science application.
      </p>
      <Activity>
        <MCQDrill questions={networkingMcqBank} />
      </Activity>
    </div>
  );
}
