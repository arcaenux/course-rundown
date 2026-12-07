// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-2).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import TopologySimulator from "@/components/networking/TopologySimulator";
import { networkSystemsFundamentalsGroups } from "@/lib/networking/networkSystemsFundamentals";

function findNsGroup(id: string) {
  const group = networkSystemsFundamentalsGroups.find((g) => g.id === id);
  if (!group) throw new Error(`Missing network-systems group: ${id}`);
  return group;
}

const topologyComparisonRows: [string, string, string, string][] = [
  ["Arrangement", "Shared backbone", "Central device", "Circular connection"],
  ["Cable requirement", "Relatively low", "Relatively high", "Moderate"],
  ["Troubleshooting", "More difficult", "Easier", "More difficult"],
  ["Important failure point", "Backbone", "Central device", "Link/device in a simple ring"],
  ["Adding devices", "Can be disruptive", "Relatively easy", "Can be difficult"],
  ["Modern LAN use", "Uncommon", "Very common", "Uncommon"],
];

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={[findNsGroup("network-topologies")]} />

      <Activity>
        <ActivityTitle>Topology failure simulator</ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: switch between bus, star, and ring, then fail the shared point (backbone
          / central switch / a ring link) versus one device&rsquo;s own connection, and watch
          exactly who loses connectivity.
        </p>
        <TopologySimulator />
      </Activity>

      <Activity>
        <ActivityTitle>Comparing the three topologies</ActivityTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="text-left p-2 text-heading font-semibold border-b border-card-border">Characteristic</th>
                <th className="text-left p-2 text-heading font-semibold border-b border-card-border">Bus</th>
                <th className="text-left p-2 text-heading font-semibold border-b border-card-border">Star</th>
                <th className="text-left p-2 text-heading font-semibold border-b border-card-border">Ring</th>
              </tr>
            </thead>
            <tbody>
              {topologyComparisonRows.map(([characteristic, bus, star, ring]) => (
                <tr key={characteristic} className="border-b border-card-border last:border-0">
                  <td className="p-2 font-semibold text-heading align-top whitespace-nowrap">{characteristic}</td>
                  <td className="p-2 text-body align-top">{bus}</td>
                  <td className="p-2 text-body align-top">{star}</td>
                  <td className="p-2 text-body align-top">{ring}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Activity>
    </div>
  );
}
