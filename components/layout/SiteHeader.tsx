import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import SearchButton from "@/components/search/SearchButton";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 h-[var(--header-height)] border-b border-card-border bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/75">
      <div className="mx-auto flex h-full max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded-[var(--radius-sm)]" aria-label="Course Rundown home">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-accent font-mono text-sm font-bold text-accent-contrast"
          >
            {"</>"}
          </span>
          <span className="hidden text-lg font-semibold text-heading sm:inline">Course Rundown</span>
        </Link>
        <nav aria-label="Main" className="ml-2 sm:ml-6">
          <Link
            href="/courses"
            className="inline-flex min-h-10 items-center rounded-[var(--radius-sm)] px-3 text-sm font-medium text-body hover:bg-muted hover:text-accent"
          >
            Courses
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <SearchButton />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
