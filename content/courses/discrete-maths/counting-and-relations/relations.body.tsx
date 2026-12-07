// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-9).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import RelationPropertyChecker from "@/components/discreteMaths/RelationPropertyChecker";
import EquivalenceClassPartitioner from "@/components/discreteMaths/EquivalenceClassPartitioner";
import { part9WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <RelationPropertyChecker />
      <EquivalenceClassPartitioner />
      <WorkedProblems problems={part9WorkedProblems} />
    </div>
  );
}
