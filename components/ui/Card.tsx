import type { ComponentProps, ElementType, ReactNode } from "react";

/** The standard surface: white (or dark) panel with border, radius and a soft shadow. */
export const cardClasses = "rounded-[var(--radius-lg)] border border-card-border bg-card shadow-[var(--shadow-sm)]";

export default function Card<T extends ElementType = "div">({
  as,
  className = "",
  interactive = false,
  children,
  ...rest
}: { as?: T; className?: string; interactive?: boolean; children: ReactNode } & Omit<ComponentProps<T>, "as" | "className" | "children">) {
  const Tag = (as ?? "div") as ElementType;
  const hover = interactive
    ? "transition-[box-shadow,border-color] hover:border-accent hover:shadow-[var(--shadow-md)] focus-within:border-accent"
    : "";
  return (
    <Tag className={`${cardClasses} ${hover} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
