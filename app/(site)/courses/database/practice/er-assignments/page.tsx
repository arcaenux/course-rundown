import { redirect } from "next/navigation";

// The ER assignments now live in the practice room as extra modules.
export default function ERAssignmentsPage() {
  redirect("/courses/database/practice/practice-room#hospital");
}
