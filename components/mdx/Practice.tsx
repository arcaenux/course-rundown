import type { ReactNode } from "react";

/**
 * A practice question with a hidden, expandable answer:
 *   <Question n={1} prompt="Why is silicon an insulator at 0 K?">
 *     <Answer>All four valence electrons are locked in covalent bonds…</Answer>
 *   </Question>
 */
export function Question({ n, prompt, children }: { n?: number; prompt: ReactNode; children: ReactNode }) {
  return (
    <div className="not-prose rounded-[var(--radius-md)] border border-card-border bg-card px-4 py-3 sm:px-5 sm:py-4">
      <p className="text-[0.98rem] font-medium leading-relaxed text-heading">
        {n !== undefined && <span className="mr-2 font-mono text-accent">Q{n}.</span>}
        {prompt}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function Answer({ children }: { children: ReactNode }) {
  return (
    <details className="group">
      <summary className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[var(--radius-sm)] text-sm font-semibold text-accent marker:hidden [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="transition-transform group-open:rotate-90">
          ▸
        </span>
        Show answer
      </summary>
      <div className="mt-2 space-y-2 border-l-2 border-success pl-3 text-[0.96rem] leading-relaxed text-body [&_strong]:text-heading">
        {children}
      </div>
    </details>
  );
}
