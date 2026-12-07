// Lesson body migrated from the CS1 page app/cpp/page.tsx (section #part-7).
// The interactive parts are unchanged; only the surrounding layout moved.
import ComingSoon from "@/components/ComingSoon";
import ComparisonTable from "@/components/reference/ComparisonTable";
import { comparisonTables } from "@/lib/comparisonTables";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {comparisonTables.map((table) => (
          <ComparisonTable key={table.id} data={table} />
        ))}
      </div>
      <ComingSoon note="The 8 golden-sentence recognition cards will appear here once the course reference material is added." />
    </div>
  );
}
