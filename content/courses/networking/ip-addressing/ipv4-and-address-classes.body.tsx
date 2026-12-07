// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-5).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import IPClassifier from "@/components/networking/IPClassifier";
import IPConfigSimulator from "@/components/networking/IPConfigSimulator";
import DHCPSimulator from "@/components/networking/DHCPSimulator";
import NATSimulator from "@/components/networking/NATSimulator";

const specialAddresses: [string, string][] = [
  ["0.0.0.0", "\"This network/host\" — a placeholder, not a real assignable address."],
  ["127.0.0.0 – 127.255.255.255", "Loopback — always refers back to the same device."],
  ["10.0.0.0 – 10.255.255.255", "Private (class A range) — not routed on the public Internet."],
  ["172.16.0.0 – 172.31.255.255", "Private (class B range)."],
  ["192.168.0.0 – 192.168.255.255", "Private (class C range) — the common home-router range."],
  ["169.254.0.0 – 169.254.255.255", "Link-local (APIPA) — a device gives itself one of these when DHCP fails."],
  ["255.255.255.255", "Limited broadcast — reaches every device on the local network."],
];

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <Activity className="space-y-4">
        <div>
          <ActivityTitle>IP address classifier</ActivityTitle>
          <p className="text-body text-sm">
            Try this: type an address and watch its class, binary form, and network/host
            split update live. Try 10.0.0.20 (class A), 144.16.72.57 (class B), and
            192.203.17.5 (class C) to see the split move.
          </p>
        </div>
        <IPClassifier />
      </Activity>

      <Activity>
        <ActivityTitle>Special-purpose addresses</ActivityTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <tbody>
              {specialAddresses.map(([range, desc]) => (
                <tr key={range} className="border-b border-card-border last:border-0">
                  <td className="p-2 font-mono text-heading whitespace-nowrap align-top">
                    {range}
                  </td>
                  <td className="p-2 text-body align-top">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Activity>

      <Activity>
        <ActivityTitle>
          IP configuration & troubleshooting simulator
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: hit a preset like &ldquo;Wrong gateway&rdquo; or &ldquo;Duplicate
          IP&rdquo;, then Test connection and read the diagnosis.
        </p>
        <IPConfigSimulator />
      </Activity>

      <Activity>
        <ActivityTitle>
          DHCP: how a device gets its IP automatically
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: hit Play to watch the DORA handshake, then see what an exhausted address
          pool looks like.
        </p>
        <DHCPSimulator />
      </Activity>

      <Activity>
        <ActivityTitle>
          NAT: sharing one public IP
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: send requests from more than one client and watch the NAT table grow.
        </p>
        <NATSimulator />
      </Activity>
    </div>
  );
}
