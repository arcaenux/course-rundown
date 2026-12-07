// Lesson body migrated from the CS1 page app/econs/page.tsx (section #e-part-12).
// The interactive parts are unchanged; only the surrounding layout moved.
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import ComparisonTable from "@/components/reference/ComparisonTable";
import { econsFundamentalsGroups } from "@/lib/econs/fundamentals";
import { econsComparisonTables } from "@/lib/econs/comparisonTables";

function findTable(id: string) {
  const table = econsComparisonTables.find((t) => t.id === id);
  if (!table) throw new Error(`Missing comparison table: ${id}`);
  return table;
}

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={econsFundamentalsGroups.filter((g) => g.id === "monetary-fiscal-policy-tools")} />
      <ComparisonTable data={findTable("monetary-vs-fiscal-policy")} />
    </div>
  );
}
