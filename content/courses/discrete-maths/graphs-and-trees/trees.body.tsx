// Lesson body migrated from the CS1 page app/discrete-maths/page.tsx (section #dm-part-11).
// The interactive parts are unchanged; only the surrounding layout moved.
import WorkedProblems from "@/components/discreteMaths/WorkedProblems";
import TreeTerminologySimulator from "@/components/discreteMaths/TreeTerminologySimulator";
import BSTBuilder from "@/components/discreteMaths/BSTBuilder";
import HuffmanCodingBuilder from "@/components/discreteMaths/HuffmanCodingBuilder";
import TreeTraversalAnimator from "@/components/discreteMaths/TreeTraversalAnimator";
import MSTComparisonSimulator from "@/components/discreteMaths/MSTComparisonSimulator";
import { part11WorkedProblems } from "@/lib/discreteMaths/workedProblems";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <TreeTerminologySimulator />
      <BSTBuilder />
      <HuffmanCodingBuilder />
      <TreeTraversalAnimator />
      <MSTComparisonSimulator />
      <WorkedProblems problems={part11WorkedProblems} />
    </div>
  );
}
