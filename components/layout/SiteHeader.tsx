import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import Logo from "@/components/brand/Logo";
import SearchButton from "@/components/search/SearchButton";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 h-[var(--header-height)] border-b border-card-border bg-page/85 backdrop-blur supports-[backdrop-filter]:bg-page/70">
      <div className="mx-auto flex h-full max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        {/* On desktop the rail carries the logo and the main links. */}
        <Link href="/" className="flex shrink-0 items-center rounded-[var(--radius-sm)] lg:hidden" aria-label="Course Rundown home">
          <Logo compact size={34} />
        </Link>
        <nav aria-label="Main" className="ml-1 sm:ml-4 lg:hidden">
          <Link
            href="/courses"
            className="inline-flex min-h-10 items-center rounded-full px-3 text-sm font-medium text-body hover:bg-muted hover:text-heading"
          >
            Courses
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0 lg:w-full lg:justify-between">
          <SearchButton />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
