// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-12).
// The interactive parts are unchanged; only the surrounding layout moved.
import ComparisonTable from "@/components/reference/ComparisonTable";
import { networkingComparisonTables } from "@/lib/networking/comparisonTables";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {networkingComparisonTables.map((table) => (
          <ComparisonTable key={table.id} data={table} />
        ))}
      </div>
    </div>
  );
}
