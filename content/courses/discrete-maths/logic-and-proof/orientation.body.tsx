// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-0).
// The interactive parts are unchanged; only the surrounding layout moved.
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import { discreteMathsFundamentalsGroups } from "@/lib/discreteMaths/fundamentals";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={discreteMathsFundamentalsGroups} />
    </div>
  );
}
