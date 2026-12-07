import Link from "next/link";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import { buttonClasses } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <p className="font-mono text-sm font-semibold text-accent">404</p>
        <h1 className="mt-2 text-3xl font-bold text-heading">This page doesn’t exist</h1>
        <p className="mt-3 text-body">
          The link may be old or mistyped. Lessons moved to new addresses in the CS2 update — try searching for the topic instead.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/courses" className={buttonClasses("primary")}>
            Browse courses
          </Link>
          <Link href="/search" className={buttonClasses("secondary")}>
            Search lessons
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
