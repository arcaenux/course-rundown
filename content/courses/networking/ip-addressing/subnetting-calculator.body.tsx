// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-7).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import SubnetCalculator from "@/components/networking/SubnetCalculator";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <Activity>
        <ActivityTitle>
          Full step-by-step subnet calculator
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: enter an address and a prefix (or a dotted mask) and see the network
          address, broadcast address, usable host range, and subnet count worked out step
          by step — the same way you&rsquo;d be expected to show it on the exam.
        </p>
        <SubnetCalculator />
      </Activity>
    </div>
  );
}
