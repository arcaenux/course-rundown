// Lesson body migrated from the CS1 page app/cpp/page.tsx (section #part-6).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import AbstractClassDemo from "@/components/simulators/AbstractClassDemo";
import VTableSimulator from "@/components/simulators/VTableSimulator";
import OverloadingOverridingDemo from "@/components/simulators/OverloadingOverridingDemo";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <Activity className="space-y-4">
        <div>
          <ActivityTitle>
            The vptr / vtable dispatch simulator
          </ActivityTitle>
          <p className="text-body text-sm">
            Try this: toggle <span className="font-mono">virtual</span> off, call{" "}
            <span className="font-mono">p-&gt;speak()</span>, then toggle it on and call it
            again — watch both the diagram and the output change.
          </p>
        </div>
        <VTableSimulator />
      </Activity>

      <Activity>
        <OverloadingOverridingDemo />
      </Activity>

      <Activity>
        <ActivityTitle>
          Abstract classes & pure virtual functions
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: attempt to create a bare Shape (real compiler error), then create
          Circle/Square objects through Shape pointers instead.
        </p>
        <AbstractClassDemo />
      </Activity>
    </div>
  );
}
