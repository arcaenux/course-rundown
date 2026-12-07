"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";

// Next 16.5 passes `retry` (not the older `reset`) to error boundaries.
export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main-content" className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <p className="font-mono text-sm font-semibold text-error">Something went wrong</p>
      <h1 className="mt-2 text-3xl font-bold text-heading">This page hit an error</h1>
      <p className="mt-3 text-body">It’s not you. Try again, and if it keeps happening please tell us using the feedback form on any course page.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className={buttonClasses("primary")}>
          Try again
        </button>
        <Link href="/courses" className={buttonClasses("secondary")}>
          Back to courses
        </Link>
      </div>
    </main>
  );
}
