// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-10).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import CollisionSimulator from "@/components/networking/CollisionSimulator";
import ARPSimulator from "@/components/networking/ARPSimulator";
import SwitchingSimulator from "@/components/networking/SwitchingSimulator";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <Activity>
        <ActivityTitle>
          Watch collisions happen — and get avoided
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: hit Play on each scenario and watch the signals actually travel and
          collide, then watch the fix play out.
        </p>
        <CollisionSimulator />
      </Activity>

      <Activity>
        <ActivityTitle>ARP: from IP to MAC</ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: hit Play and watch Host A&apos;s ARP cache go from empty to populated.
        </p>
        <ARPSimulator />
      </Activity>

      <Activity>
        <ActivityTitle>
          Switching & MAC address learning
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: hit Play and watch the CAM table fill in, and notice when the switch
          floods versus forwards to just one port.
        </p>
        <SwitchingSimulator />
      </Activity>
    </div>
  );
}
