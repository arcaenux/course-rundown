import type { ReactNode } from "react";

type Kind = "note" | "tip" | "warning" | "mistake" | "example" | "definition";

const styles: Record<Kind, { label: string; icon: string; box: string; title: string }> = {
  note: { label: "Note", icon: "ℹ", box: "border-info bg-info-bg", title: "text-info" },
  tip: { label: "Tip", icon: "★", box: "border-success bg-success-bg", title: "text-success" },
  warning: { label: "Warning", icon: "!", box: "border-warning bg-warning-bg", title: "text-warning" },
  mistake: { label: "Common mistake", icon: "✗", box: "border-error bg-error-bg", title: "text-error" },
  example: { label: "Worked example", icon: "✎", box: "border-accent bg-accent-bg", title: "text-accent" },
  definition: { label: "Definition", icon: "≡", box: "border-card-border bg-muted", title: "text-heading" },
};

/**
 * A highlighted box for notes, tips, warnings, common mistakes, worked examples and definitions.
 * Usage in MDX: <Callout type="mistake" title="Forgetting the 0.7 V drop">…</Callout>
 */
export default function Callout({
  type = "note",
  title,
  children,
}: {
  type?: Kind;
  title?: string;
  children: ReactNode;
}) {
  const s = styles[type];
  return (
    <aside className={`not-prose rounded-[var(--radius-md)] border-l-4 px-4 py-3 sm:px-5 sm:py-4 ${s.box}`}>
      <p className={`flex items-center gap-2 text-sm font-semibold ${s.title}`}>
        <span aria-hidden="true">{s.icon}</span>
        {title ?? s.label}
        {title && <span className="sr-only">({s.label})</span>}
      </p>
      <div className="mt-2 space-y-3 text-[0.98rem] leading-relaxed text-body [&_strong]:text-heading [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
        {children}
      </div>
    </aside>
  );
}
