// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-8).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import VLSMBuilder from "@/components/networking/VLSMBuilder";
import FLSMLab from "@/components/networking/FLSMLab";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <Activity>
        <ActivityTitle>FLSM lab</ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: pick a prefix that satisfies both requirements, click Check, and use the
          hints to correct a wrong guess rather than just seeing the answer.
        </p>
        <FLSMLab />
      </Activity>
      <Activity>
        <VLSMBuilder />
      </Activity>
    </div>
  );
}
