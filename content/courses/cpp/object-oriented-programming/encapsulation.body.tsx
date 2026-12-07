// Lesson body migrated from the CS1 page app/cpp/page.tsx (section #part-3).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import StaticFriendThisDemo from "@/components/simulators/StaticFriendThisDemo";
import AccessControlGrid from "@/components/simulators/AccessControlGrid";
import EncapsulationDemo from "@/components/oop/EncapsulationDemo";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <EncapsulationDemo />
      <Activity className="space-y-4">
        <div>
          <ActivityTitle>Access-control grid</ActivityTitle>
          <p className="text-body text-sm">
            Click any cell to see whether that access level is allowed in that context, and why.
          </p>
        </div>
        <AccessControlGrid />
      </Activity>

      <Activity>
        <ActivityTitle>
          static members, the this pointer, and friend
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: add a few students and watch the shared static counter go up every
          time, while each student keeps their own separate name.
        </p>
        <StaticFriendThisDemo />
      </Activity>
    </div>
  );
}
