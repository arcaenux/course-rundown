// Lesson body migrated from the CS1 page app/networking/page.tsx (section #n-part-11).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import EncapsulationSimulator from "@/components/networking/EncapsulationSimulator";
import TCPHandshakeSimulator from "@/components/networking/TCPHandshakeSimulator";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <Activity className="space-y-4">
        <div>
          <ActivityTitle>
            Watch a message travel down, across, and back up the stack
          </ActivityTitle>
          <p className="text-body text-sm">
            Try this: hit Play and watch the data gain a header at every layer going down,
            cross the wire, then lose each header again going up at the other end — TCP/IP&rsquo;s
            4-layer model in motion (in place of OSI&rsquo;s fuller 7-layer model).
          </p>
        </div>
        <EncapsulationSimulator />
      </Activity>

      <Activity>
        <ActivityTitle>What IP, TCP, and UDP each do</ActivityTitle>
        <ul className="space-y-2">
          <li className="text-sm text-body flex gap-2">
            <span className="text-accent shrink-0">•</span>
            <span>
              <strong className="text-heading">IP</strong> gets packets from source to
              destination and handles routing — but it&rsquo;s unreliable: packets can be
              lost, arrive out of order, or be duplicated.
            </span>
          </li>
          <li className="text-sm text-body flex gap-2">
            <span className="text-accent shrink-0">•</span>
            <span>
              <strong className="text-heading">TCP</strong> sits on top of IP and adds
              reliability: it splits messages into packets, reassembles them in order, and
              resends anything lost — at the cost of extra overhead and setup time.
            </span>
          </li>
          <li className="text-sm text-body flex gap-2">
            <span className="text-accent shrink-0">•</span>
            <span>
              <strong className="text-heading">UDP</strong> also sits on IP but skips all
              that: no splitting, no resending, no guaranteed order — simpler and faster,
              good for small messages like a DNS query where speed matters more than
              guaranteed delivery.
            </span>
          </li>
        </ul>
      </Activity>

      <Activity>
        <ActivityTitle>
          TCP&rsquo;s three-way handshake vs UDP
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: play the handshake normally, then tick the box to lose the final ACK and
          watch TCP recover — then send a UDP packet and lose it, and notice nothing recovers
          automatically.
        </p>
        <TCPHandshakeSimulator />
      </Activity>
    </div>
  );
}
