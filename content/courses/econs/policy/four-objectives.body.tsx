// Lesson body migrated from the CS1 page app/econs/page.tsx (section #e-part-10).
// The interactive parts are unchanged; only the surrounding layout moved.
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import { econsFundamentalsGroups } from "@/lib/econs/fundamentals";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet
        groups={econsFundamentalsGroups.filter((g) => g.id === "four-objectives-relationship")}
      />
    </div>
  );
}
