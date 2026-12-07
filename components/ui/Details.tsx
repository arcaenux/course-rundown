import type { ReactNode } from "react";

/** Native, keyboard-accessible disclosure. Used for hidden answers and optional detail. */
export default function Details({ summary, children, open = false }: { summary: ReactNode; children: ReactNode; open?: boolean }) {
  return (
    <details
      open={open}
      className="group rounded-[var(--radius-md)] border border-card-border bg-card [&[open]]:shadow-[var(--shadow-sm)]"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-sm font-semibold text-heading marker:hidden [&::-webkit-details-marker]:hidden">
        <span>{summary}</span>
        <span aria-hidden="true" className="text-secondary transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="space-y-3 border-t border-card-border px-4 py-3 text-[0.98rem] leading-relaxed text-body">{children}</div>
    </details>
  );
}
