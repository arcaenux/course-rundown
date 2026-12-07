import type { ReactNode } from "react";

export default function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-dashed border-card-border bg-muted/50 px-6 py-10 text-center">
      <p className="text-base font-semibold text-heading">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-secondary">{children}</div>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
