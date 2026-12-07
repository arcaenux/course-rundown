// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-4).
// The interactive parts are unchanged; only the surrounding layout moved.
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import { networkSystemsFundamentalsGroups } from "@/lib/networking/networkSystemsFundamentals";

function findNsGroup(id: string) {
  const group = networkSystemsFundamentalsGroups.find((g) => g.id === id);
  if (!group) throw new Error(`Missing network-systems group: ${id}`);
  return group;
}

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={[findNsGroup("network-security-and-safety")]} />
    </div>
  );
}
