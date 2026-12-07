// Lesson body migrated from the CS1 page app/cpp/page.tsx (section #part-5).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import MultipleInheritanceDemo from "@/components/simulators/MultipleInheritanceDemo";
import InheritanceBuilder from "@/components/simulators/InheritanceBuilder";
import InheritanceDemo from "@/components/oop/InheritanceDemo";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <InheritanceDemo />
      <Activity>
        <ActivityTitle>
          Hierarchy builder, access, and construction order
        </ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: connect Dog to Animal, then Puppy to Dog, then spawn and destroy a
          Puppy object to watch the construction/destruction order.
        </p>
        <InheritanceBuilder />
      </Activity>

      <Activity>
        <ActivityTitle>Multiple inheritance</ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: connect Duck to both Flyer and Swimmer and watch it pick up abilities
          from both base classes at once.
        </p>
        <MultipleInheritanceDemo />
      </Activity>
    </div>
  );
}
