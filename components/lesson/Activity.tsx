import type { ReactNode } from "react";
import { cardClasses } from "@/components/ui/Card";
import { slugify, textOf } from "@/lib/text";

/** The framed panel that holds one interactive simulator or worked activity in a lesson. */
export default function Activity({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`${cardClasses} p-5 sm:p-6 ${className}`}>{children}</section>;
}

/**
 * The heading of an Activity. It gets an id so the lesson's table of contents can link to it.
 * Rendered as h2 because activities are top-level sections of a lesson page (whose h1 is the title).
 */
export function ActivityTitle({ children }: { children: ReactNode }) {
  return (
    <h2 id={slugify(textOf(children))} className="mb-1 scroll-mt-24 text-lg font-semibold text-heading">
      {children}
    </h2>
  );
}
