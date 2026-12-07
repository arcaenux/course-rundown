import Link from "next/link";

type Target = { href: string; title: string } | undefined;

export default function PrevNext({ previous, next }: { previous: Target; next: Target }) {
  if (!previous && !next) return null;
  const card =
    "group flex min-h-20 flex-col justify-center gap-1 rounded-[var(--radius-md)] border border-card-border bg-card px-5 py-4 transition-colors hover:border-accent";
  return (
    <nav aria-label="Lesson navigation" className="grid gap-4 sm:grid-cols-2">
      {previous ? (
        <Link href={previous.href} rel="prev" className={card}>
          <span className="text-xs font-semibold uppercase tracking-wide text-secondary">← Previous</span>
          <span className="font-medium text-heading group-hover:text-accent">{previous.title}</span>
        </Link>
      ) : (
        <span className="hidden sm:block" />
      )}
      {next && (
        <Link href={next.href} rel="next" className={`${card} sm:items-end sm:text-right`}>
          <span className="text-xs font-semibold uppercase tracking-wide text-secondary">Next →</span>
          <span className="font-medium text-heading group-hover:text-accent">{next.title}</span>
        </Link>
      )}
    </nav>
  );
}
