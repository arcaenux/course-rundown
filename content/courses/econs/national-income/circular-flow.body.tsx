// Lesson body migrated from the CS1 page app/econs/page.tsx (section #e-part-1).
// The interactive parts are unchanged; only the surrounding layout moved.
import CircularFlowSimulator from "@/components/econs/CircularFlowSimulator";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <CircularFlowSimulator />
    </div>
  );
}
