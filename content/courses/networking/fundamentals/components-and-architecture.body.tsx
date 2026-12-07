// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-1).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import ExplainerBox from "@/components/ExplainerBox";
import { networkSystemsFundamentalsGroups } from "@/lib/networking/networkSystemsFundamentals";

function findNsGroup(id: string) {
  const group = networkSystemsFundamentalsGroups.find((g) => g.id === id);
  if (!group) throw new Error(`Missing network-systems group: ${id}`);
  return group;
}

const componentRoles: [string, string][] = [
  ["Computer", "Generates or receives user data"],
  ["Switch", "Connects devices within the LAN"],
  ["Router", "Connects the LAN to other networks"],
  ["Modem/ONT", "Terminates the communication service provided by the ISP, depending on access technology"],
  ["ISP", "Provides connectivity to the wider Internet"],
];

const internetAccessSteps = [
  "Your computer generates a request.",
  "The local network carries the request towards the router.",
  "The router forwards the packet outside the local network.",
  "The ISP provides connectivity to other networks.",
  "Routers across interconnected networks forward the packet towards its destination.",
  "The destination server responds.",
  "The response travels back through networks towards your computer.",
];

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={[findNsGroup("what-is-a-network"), findNsGroup("network-devices")]} />

      <Activity className="space-y-4">
        <ActivityTitle>Putting the components together</ActivityTitle>
        <ExplainerBox title="Think about it">
          What would happen if the switch failed? What if the router failed? What if the
          Internet connection failed? What if one computer&rsquo;s Ethernet cable failed?
          (Answer these with the topology simulator in the next part.)
        </ExplainerBox>
        <div className="rounded-xl bg-muted p-4 sm:p-6 space-y-3 font-mono text-sm text-center">
          <p className="font-semibold text-heading">INTERNET</p>
          <p className="text-secondary">↕</p>
          <p className="text-body">ISP</p>
          <p className="text-secondary">↕</p>
          <p className="text-body">Modem / ONT</p>
          <p className="text-secondary">↕</p>
          <p className="text-body">Router</p>
          <p className="text-secondary">↕</p>
          <p className="text-body">Switch</p>
          <p className="text-secondary">↕</p>
          <p className="text-body">PC1 · PC2 · Server · Printer</p>
          <p className="text-secondary">↕ (from Server)</p>
          <p className="text-body">Access Point</p>
          <p className="text-secondary">↕</p>
          <p className="text-body">Laptop · Phone · Tablet</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="text-left p-2 text-heading font-semibold border-b border-card-border">Component</th>
                <th className="text-left p-2 text-heading font-semibold border-b border-card-border">Role</th>
              </tr>
            </thead>
            <tbody>
              {componentRoles.map(([c, r]) => (
                <tr key={c} className="border-b border-card-border last:border-0">
                  <td className="p-2 font-mono text-heading whitespace-nowrap align-top">{c}</td>
                  <td className="p-2 text-body align-top">{r}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Activity>

      <Activity>
        <ActivityTitle>What happens when you access the Internet?</ActivityTitle>
        <ol className="space-y-1.5 list-decimal list-inside">
          {internetAccessSteps.map((s) => (
            <li key={s} className="text-sm text-body">{s}</li>
          ))}
        </ol>
        <p className="text-xs text-secondary mt-3">Key idea: the Internet is a network of interconnected networks.</p>
      </Activity>
    </div>
  );
}
