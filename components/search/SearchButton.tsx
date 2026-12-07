"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// The dialog (and MiniSearch + the index) only download when search is first opened.
const SearchDialog = dynamic(() => import("./SearchDialog"), { ssr: false });

export default function SearchButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K /"
        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-card-border bg-card px-3 text-sm text-secondary transition-colors hover:border-accent hover:text-accent sm:w-56 lg:w-80"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="hidden sm:inline">Search lessons…</span>
        <span className="sr-only sm:hidden">Search lessons</span>
        <kbd className="ml-auto hidden rounded border border-card-border px-1.5 font-mono text-[11px] sm:inline">/</kbd>
      </button>
      {open && <SearchDialog onClose={() => setOpen(false)} />}
    </>
  );
}
