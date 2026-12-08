import type { ReactNode } from "react";

/**
 * The shared shell for every simulation: a titled panel with a short "what to
 * watch" line, the stage and controls, and a small print footnote.
 *
 * The panel is a `figure` with a group label so screen-reader users get the
 * description before the interactive parts.
 */
export default function SimFrame({
  title,
  intro,
  children,
  footnote,
}: {
  title: string;
  intro: string;
  children: ReactNode;
  footnote?: string;
}) {
  return (
    <figure
      className="not-prose my-6 space-y-4 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5"
      role="group"
      aria-label={`${title}. ${intro}`}
    >
      <div className="space-y-1">
        <p className="text-sm font-semibold text-heading">{title}</p>
        <p className="text-sm text-secondary">{intro}</p>
      </div>
      {children}
      {footnote ? <figcaption className="text-xs text-secondary">{footnote}</figcaption> : null}
    </figure>
  );
}
