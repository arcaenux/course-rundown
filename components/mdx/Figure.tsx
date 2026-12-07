import type { ReactNode } from "react";

/**
 * Wraps any visual with a caption and an optional longer text description for
 * screen-reader users (and anyone who prefers reading to looking).
 */
export default function Figure({ caption, description, children }: { caption: string; description?: string; children: ReactNode }) {
  return (
    <figure className="not-prose my-6 space-y-2">
      <div className="overflow-x-auto rounded-[var(--radius-md)] border border-card-border bg-card p-3 sm:p-4">{children}</div>
      <figcaption className="text-sm text-secondary">
        {caption}
        {description && (
          <details className="mt-1">
            <summary className="cursor-pointer text-xs font-medium text-accent">Text description</summary>
            <p className="mt-1 text-sm text-body">{description}</p>
          </details>
        )}
      </figcaption>
    </figure>
  );
}
