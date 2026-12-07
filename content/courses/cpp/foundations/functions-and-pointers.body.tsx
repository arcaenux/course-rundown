// Lesson body migrated from the CS1 page app/cpp/page.tsx (section #part-1).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import MemorySimulator from "@/components/simulators/MemorySimulator";
import PointersReferencesDeepDive from "@/components/simulators/PointersReferencesDeepDive";
import CallByValueReferenceDemo from "@/components/simulators/CallByValueReferenceDemo";
import RecursionSimulator from "@/components/simulators/RecursionSimulator";
import ExceptionSimulator from "@/components/simulators/ExceptionSimulator";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <Activity>
        <ActivityTitle>Pointers & references, explained properly</ActivityTitle>
        <p className="text-body text-sm mb-4">
          Start here if pointers and references still feel confusing — this walks through
          what they actually are, one line at a time, before you try the free-form
          playground below.
        </p>
        <PointersReferencesDeepDive />
      </Activity>

      <Activity className="space-y-4">
        <div>
          <ActivityTitle>
            Memory & Pointers Playground
          </ActivityTitle>
          <p className="text-body text-sm">
            Now try it yourself. Try this: create a variable, add a pointer, then click
            &ldquo;point to&hellip;&rdquo; and click the variable to link them — watch the
            arrow appear. Allocate on the heap with <span className="font-mono">new</span>,
            then try <span className="font-mono">delete</span> followed by dereferencing the
            same pointer, or remove its owning variable without deleting first.
          </p>
        </div>
        <MemorySimulator />
      </Activity>

      <Activity className="space-y-4">
        <div>
          <ActivityTitle>
            Quick recap: call by value vs call by reference
          </ActivityTitle>
          <p className="text-body text-sm">
            Predict the two outputs, then run the calls to check yourself.
          </p>
        </div>
        <CallByValueReferenceDemo />
      </Activity>

      <Activity>
        <ActivityTitle>
          Recursion: watch the call stack grow and unwind
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: pick a value of n and hit Play, then use ◀ ▶ to step through each call
          being pushed and each return being computed on the way back out.
        </p>
        <RecursionSimulator />
      </Activity>

      <Activity>
        <ActivityTitle>
          Exception handling: how throw/catch unwinds the stack
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: hit Play and watch an exception thrown deep in the call stack skip
          straight past every frame without a matching catch, until it finds one that has it.
        </p>
        <ExceptionSimulator />
      </Activity>
    </div>
  );
}
