// Lesson body migrated from the CS1 page app/cpp/page.tsx (section #part-4).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import AbstractionDemo from "@/components/simulators/AbstractionDemo";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <Activity className="space-y-4">
        <div>
          <ActivityTitle>
            An ATM&rsquo;s interface vs its implementation
          </ActivityTitle>
          <p className="text-body text-sm">
            Try this: press a button to use the interface, then toggle &ldquo;Show
            implementation&rdquo; to reveal what&rsquo;s hidden behind it.
          </p>
        </div>
        <AbstractionDemo />
      </Activity>
    </div>
  );
}
