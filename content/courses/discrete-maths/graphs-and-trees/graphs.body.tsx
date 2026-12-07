// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-10).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import GraphBuilder from "@/components/discreteMaths/GraphBuilder";
import NamedGraphExplorer from "@/components/discreteMaths/NamedGraphExplorer";
import DijkstraSimulator from "@/components/discreteMaths/DijkstraSimulator";
import { part10WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <GraphBuilder />
      <NamedGraphExplorer />
      <DijkstraSimulator />
      <WorkedProblems problems={part10WorkedProblems} />
    </div>
  );
}
