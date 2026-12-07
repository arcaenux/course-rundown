import type { ReactNode } from "react";

export default function PageHeader({ eyebrow, title, children }: { eyebrow?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <header className="space-y-3">
      {eyebrow && <div className="text-xs font-semibold uppercase tracking-wide text-accent">{eyebrow}</div>}
      <h1 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">{title}</h1>
      {children && <div className="max-w-3xl text-lg leading-relaxed text-body">{children}</div>}
    </header>
  );
}
