import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-contrast hover:bg-accent-hover",
  secondary: "border border-card-border bg-card text-heading hover:border-accent hover:text-accent",
  ghost: "text-accent hover:bg-accent-bg",
};

// Every size keeps the tap target at least 24×24 px (WCAG 2.5.8); md and lg go well beyond.
const sizes: Record<Size, string> = {
  sm: "min-h-8 px-3.5 text-sm",
  md: "min-h-10 px-5 text-sm",
  lg: "min-h-12 px-6 text-base",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}

type CommonProps = { variant?: Variant; size?: Size; className?: string; children: ReactNode };

/** A button, or a link styled as one when `href` is given. */
export default function Button(
  props: CommonProps & (({ href: string } & Omit<ComponentProps<typeof Link>, "href" | "className">) | ({ href?: undefined } & ComponentProps<"button">))
) {
  const { variant, size, className, children, ...rest } = props;
  const classes = buttonClasses(variant, size, className);
  if ("href" in rest && rest.href !== undefined) {
    return (
      <Link {...(rest as ComponentProps<typeof Link>)} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" {...(rest as ComponentProps<"button">)} className={classes}>
      {children}
    </button>
  );
}
