// Lesson body migrated from the CS1 page app/cpp/page.tsx (section #part-0).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import FoundationCard from "@/components/FoundationCard";
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import ArraySearchSortSimulator from "@/components/simulators/ArraySearchSortSimulator";
import BitwisePrecedenceSimulator from "@/components/simulators/BitwisePrecedenceSimulator";
import { foundations } from "@/lib/foundations";
import { basicsGroups } from "@/lib/basics";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <p className="text-sm text-secondary">
        Click a topic to expand it. Start here, then use the deep-dive lessons below for
        the interactive simulations.
      </p>
      <BasicsCheatsheet groups={basicsGroups} />
      <div className="space-y-6">
        {foundations.map((data) => (
          <FoundationCard key={data.id} data={data} />
        ))}
      </div>

      <Activity>
        <ActivityTitle>
          Arrays in action: searching and sorting
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: switch between linear search and bubble sort, then hit Play and watch
          each comparison happen.
        </p>
        <ArraySearchSortSimulator />
      </Activity>

      <Activity>
        <ActivityTitle>
          Bitwise operators & operator precedence
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: toggle individual bits of A and B and watch AND/OR/XOR/NOT update live,
          then step through why 2 + 3 * 4 - 1 evaluates to 13, not 19.
        </p>
        <BitwisePrecedenceSimulator />
      </Activity>
    </div>
  );
}
