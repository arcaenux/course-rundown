import Link from "next/link";

// The project credit appears here and nowhere else: small, muted, normal weight (see docs/DECISIONS.md D10).
export default function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-card-border bg-muted">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-secondary sm:flex-row sm:px-6 lg:px-8">
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/courses" className="hover:text-accent">
            Courses
          </Link>
          <Link href="/search" className="hover:text-accent">
            Search
          </Link>
        </nav>
        <p className="text-xs font-normal text-secondary">Built by @astrolab</p>
      </div>
    </footer>
  );
}
