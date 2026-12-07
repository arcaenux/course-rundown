// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-0).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import BasicsCheatsheet from "@/components/basics/BasicsCheatsheet";
import DNSSimulator from "@/components/networking/DNSSimulator";
import FirewallSimulator from "@/components/networking/FirewallSimulator";
import { networkingFundamentalsGroups } from "@/lib/networking/fundamentals";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <BasicsCheatsheet groups={networkingFundamentalsGroups} />

      <Activity>
        <ActivityTitle>DNS: turning names into addresses</ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: hit Play and follow the resolver&apos;s chain from root to TLD to
          authoritative server.
        </p>
        <DNSSimulator />
      </Activity>

      <Activity>
        <ActivityTitle>Firewall rules in action</ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: fire a few of the preset packets and see which rule catches each one —
          including the ones nothing explicitly allows.
        </p>
        <FirewallSimulator />
      </Activity>
    </div>
  );
}
