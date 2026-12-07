"use client";

import { useEffect, useRef } from "react";
import SearchResults from "./SearchResults";

/** Modal search opened from the header (or with "/" or Ctrl/⌘-K). Uses the native <dialog>. */
export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => opener?.focus(); // return focus to whatever opened search
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label="Search lessons"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close(); // click on the backdrop
      }}
      className="m-auto mt-[10vh] w-[min(42rem,calc(100vw-2rem))] max-h-[75vh] overflow-y-auto rounded-[var(--radius-lg)] border border-card-border bg-page p-4 text-body shadow-[var(--shadow-lg)] backdrop:bg-black/50 sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-heading">Search lessons</h2>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="inline-flex min-h-8 items-center rounded-[var(--radius-sm)] px-2 text-sm text-secondary hover:text-accent"
        >
          Close <span className="sr-only">search</span>
          <kbd className="ml-2 rounded border border-card-border px-1.5 font-mono text-[11px]" aria-hidden="true">
            Esc
          </kbd>
        </button>
      </div>
      <SearchResults autoFocus onNavigate={() => ref.current?.close()} />
    </dialog>
  );
}
