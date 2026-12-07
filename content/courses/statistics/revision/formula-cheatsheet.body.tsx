// Lesson body migrated from the CS1 page app/statistics/page.tsx (section #stats-part-13).
// The interactive parts are unchanged; only the surrounding layout moved.
import FormulaCheatsheet from "@/components/statistics/FormulaCheatsheet";
import { statisticsFormulaSheet } from "@/lib/statistics/formulaSheet";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <FormulaCheatsheet sections={statisticsFormulaSheet} />
    </div>
  );
}
