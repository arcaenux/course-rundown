// Lesson body migrated from the CS1 page app/econs/page.tsx (section #e-part-6).
// The interactive parts are unchanged; only the surrounding layout moved.
import ComparisonTable from "@/components/reference/ComparisonTable";
import CPICalculator from "@/components/econs/CPICalculator";
import ADASInflationSimulator from "@/components/econs/ADASInflationSimulator";
import { econsComparisonTables } from "@/lib/econs/comparisonTables";

function findTable(id: string) {
  const table = econsComparisonTables.find((t) => t.id === id);
  if (!table) throw new Error(`Missing comparison table: ${id}`);
  return table;
}

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <CPICalculator />
      <ADASInflationSimulator />
      <ComparisonTable data={findTable("demand-pull-vs-cost-push")} />
    </div>
  );
}
