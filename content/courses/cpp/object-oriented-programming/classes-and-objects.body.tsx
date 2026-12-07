// Lesson body migrated from the CS1 page app/cpp/page.tsx (section #part-2).
// The interactive parts are unchanged; only the surrounding layout moved.
import Activity, { ActivityTitle } from "@/components/lesson/Activity";
import VectorBasicsDemo from "@/components/simulators/VectorBasicsDemo";
import ClassesObjectsDemo from "@/components/oop/ClassesObjectsDemo";

export default function LessonBody() {
  return (
    <div className="space-y-6">
      <ClassesObjectsDemo />
      <Activity>
        <ActivityTitle>std::vector basics</ActivityTitle>
        <p className="text-body text-sm mb-4">
          Try this: push_back a few values, then compare nums[i] (unchecked) against
          nums.at(i) (bounds-checked) on an out-of-range index.
        </p>
        <VectorBasicsDemo />
      </Activity>
    </div>
  );
}
