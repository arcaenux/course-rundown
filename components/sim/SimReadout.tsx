import type { ReactNode } from "react";

/** A responsive grid of live numbers under a simulation. */
export function ReadoutGrid({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">{children}</dl>;
}

/** One labelled number. `hint` explains what the number means. */
export function Readout({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-sm)] bg-card p-3">
      <dt className="text-xs text-secondary">{label}</dt>
      <dd className="font-mono text-base text-heading">{value}</dd>
      {hint ? <dd className="mt-0.5 text-xs text-secondary">{hint}</dd> : null}
    </div>
  );
}
