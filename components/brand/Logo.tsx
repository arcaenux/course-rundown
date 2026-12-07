/**
 * The Course Rundown mark: a route that winds through two lesson checkpoints to a
 * yellow goal, which is what the site is: a run down each course, one step at a time.
 * The tile follows the theme (ink on light pages, paper on dark ones); the goal stays yellow.
 */
export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="11" fill="var(--ink)" />
      <path
        d="M11 29.5C11 23 21 27 20 20.5S29 18.5 29 11.5"
        fill="none"
        stroke="var(--ink-contrast)"
        strokeWidth="2.6"
        strokeLinecap="round"
        
        opacity="0.45"
      />
      <circle cx="11" cy="29.5" r="3.1" fill="var(--ink-contrast)" />
      <circle cx="20" cy="20.5" r="2.6" fill="var(--ink-contrast)" />
      <circle cx="29" cy="11.5" r="4.6" fill="var(--highlight)" />
      <path d="m27 11.6 1.4 1.4 2.7-2.9" fill="none" stroke="var(--highlight-contrast)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Mark plus wordmark. `compact` hides the words below the sm breakpoint. */
export default function Logo({ compact = false, size = 36 }: { compact?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className={`${compact ? "hidden sm:inline" : "inline"} text-[1.05rem] leading-none tracking-tight text-heading`}>
        <span className="font-semibold">Course</span> <span className="font-normal text-secondary">Rundown</span>
      </span>
    </span>
  );
}
