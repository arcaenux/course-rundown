// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-0).
// The interactive parts are unchanged; only the surrounding layout moved.
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import { statisticsFundamentalsGroups } from "@/lib/statistics/fundamentals";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={statisticsFundamentalsGroups} />
    </div>
  );
}
