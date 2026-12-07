// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-9).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import CIDRCalculator from "@/components/networking/CIDRCalculator";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <Activity>
        <ActivityTitle>CIDR block calculator</ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: change the prefix, or type an address that isn&rsquo;t block-aligned
          (like 144.16.192.30/29) to see the validity check catch it.
        </p>
        <CIDRCalculator />
      </Activity>
    </div>
  );
}
