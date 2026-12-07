// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-6).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import ANDOperationSimulator from "@/components/networking/ANDOperationSimulator";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <Activity>
        <ActivityTitle>
          Live AND-operation simulator
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: change the mask from 255.255.0.0 to 255.255.192.0 (or click the preset)
          and watch which bits survive the AND — and how the network address changes.
        </p>
        <ANDOperationSimulator />
      </Activity>
    </div>
  );
}
