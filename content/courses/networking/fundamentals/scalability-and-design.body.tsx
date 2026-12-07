// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-3).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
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
      <BasicsCheatsheet groups={[findNsGroup("scalability-and-design")]} />

      <Activity className="space-y-3">
        <ActivityTitle>
          Worked example: a 40-computer lab with a printer, a server, and Internet access
        </ActivityTitle>
        <div className="space-y-2">
          {[
            ["1. Topology", "Star — easy to add computers, individual connection faults can be isolated, and modern Ethernet switches support efficient communication."],
            ["2. Central device", "An appropriately sized switch, or a combination of switches."],
            ["3. Transmission medium", "Twisted-pair Ethernet cable connecting desktop computers to the switch."],
            ["4. Internet connectivity", "Connect the LAN through a router and the appropriate ISP termination equipment (modem/ONT)."],
            ["5. Scalability", "Allow for additional computers, switch ports, future wireless access, and additional bandwidth."],
            ["6. Security", "Strong authentication, appropriate firewall controls, malware protection, regular software updates, user security awareness, and regular backups."],
          ].map(([step, detail]) => (
            <div key={step} className="rounded-lg bg-muted p-3">
              <p className="text-sm font-semibold text-heading">{step}</p>
              <p className="text-sm text-body">{detail}</p>
            </div>
          ))}
        </div>
      </Activity>

      <Activity className="space-y-3">
        <ActivityTitle>
          Authentic learning activity, fully worked: the 50-to-70-computer ICT lab
        </ActivityTitle>
        <p className="text-sm text-body">
          Scenario: an ICT lab starting with 50 desktop computers, two network printers, one
          file server, Wi-Fi access for lecturers, and Internet access — expected to grow to
          70 computers within three years, used for web browsing, online examinations, cloud
          services, downloading lecture materials, and shared files.
        </p>
        <div className="space-y-2">
          {[
            ["Topology", "Star topology. Each computer gets an independent connection to the switch, so a fault on one cable never takes down the exam session for everyone else — critical given online examinations are part of the workload — and adding the extra 20 computers later only means running new cables to free switch ports, not redesigning anything."],
            ["Devices required", "One or more Ethernet switches (with spare ports for growth), a router, modem/ONT, one or more wireless access points (for lecturer Wi-Fi), one file server, and two network printers connected into the switch like any other end device."],
            ["Transmission media", "Twisted-pair Ethernet for the 50 (soon 70) fixed desktop computers — inexpensive and easy to install at this scale — and Wi-Fi via access points specifically for the lecturers who need mobile access, not the fixed desktops."],
            ["Internet connectivity", "The switch feeds into a router, which connects to the ISP's modem/ONT, which terminates the ISP's actual service — the same Computer → Switch → Router → Modem/ONT → ISP → Internet chain as any other design."],
            ["Future expansion", "Choose a switch (or switches) with enough spare ports for the 20 additional computers now, rather than buying an exactly-sized switch that would need full replacement later; leave headroom in the IP addressing scheme and confirm the Internet connection's bandwidth can absorb 70 concurrent users rather than 50."],
            ["Security measures", "Strong, unique passwords and multi-factor authentication where available for staff/admin access; a firewall between the LAN and the router/Internet connection; malware protection and regular software updates on every machine; regular backups of the file server; and basic Internet-safety and phishing awareness for students using the lab for online exams."],
            ["Bandwidth requirements", "Online examinations, cloud services, and downloading lecture materials are all listed as significant bandwidth consumers — the connection needs to comfortably support up to 70 concurrent users doing this simultaneously, not just 50, since the design must hold up after the planned expansion, not only on day one."],
          ].map(([label, detail]) => (
            <div key={label} className="rounded-lg bg-muted p-3">
              <p className="text-sm font-semibold text-heading">{label}</p>
              <p className="text-sm text-body">{detail}</p>
            </div>
          ))}
        </div>
      </Activity>

      <Activity className="space-y-3">
        <ActivityTitle>Challenge activity, fully worked: bus vs star</ActivityTitle>
        <p className="text-sm text-body">
          Designer A recommends bus topology because it requires less cable. Designer B
          recommends star topology because each computer connects independently to a central
          switch.
        </p>
        <p className="text-sm text-body">
          <strong className="text-heading">Recommendation: star.</strong> Its advantages —
          easy fault isolation, easy addition of devices, good performance with switches —
          directly serve a lab that expects growth and needs to stay usable while individual
          faults are fixed. Its disadvantage (more cabling than bus) is a one-time cost, not a
          recurring operational risk.
        </p>
        <p className="text-sm text-body">
          <strong className="text-heading">Disadvantages that still remain:</strong> the
          central switch is now a single point of failure for the whole lab, and star does
          need more upfront cabling than bus.
        </p>
        <p className="text-sm text-body">
          <strong className="text-heading">Effect of growth from 50 to 70 computers:</strong>{" "}
          this strengthens the case for star. Bus topology&rsquo;s main advantage (less cable)
          matters less as the network grows, while its main weakness (a single backbone
          failure disabling every device) becomes more costly the more devices depend on that
          one shared cable. Star&rsquo;s ability to add devices without disrupting the
          existing network is exactly what a planned expansion needs.
        </p>
        <p className="text-sm text-body">
          <strong className="text-heading">If cost were the dominant constraint:</strong> bus
          topology&rsquo;s lower cabling cost becomes more tempting for a very small,
          budget-constrained, non-critical network. But for an institution running online
          examinations — where a single backbone failure could disrupt an entire cohort
          mid-exam — the reliability and fault-isolation case for star still outweighs the
          extra cable cost in most realistic scenarios. The honest exam answer is to state
          this trade-off explicitly, not to pretend cost has no effect on the decision at all.
        </p>
      </Activity>
    </div>
  );
}
