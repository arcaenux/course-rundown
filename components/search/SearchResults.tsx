"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadSearch, type SearchHit } from "@/lib/search";

type Status = "loading" | "ready" | "error";

/** Search box + live results. Shared by the header dialog and the /search page. */
export default function SearchResults({
  initialQuery = "",
  autoFocus = false,
  onNavigate,
  onQueryChange,
}: {
  initialQuery?: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
  onQueryChange?: (q: string) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState<Status>("loading");
  const [search, setSearch] = useState<((q: string) => SearchHit[]) | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let alive = true;
    loadSearch()
      .then((fn) => {
        if (!alive) return;
        setSearch(() => fn);
        setStatus("ready");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, []);

  const results = search ? search(query) : [];

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      document.getElementById(`search-result-${active}`)?.click();
    }
  }

  return (
    <div>
      <label htmlFor="lesson-search" className="sr-only">
        Search lessons
      </label>
      <input
        id="lesson-search"
        type="search"
        role="combobox"
        aria-expanded={results.length > 0}
        aria-controls="lesson-search-results"
        aria-activedescendant={results[active] ? `search-result-${active}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          onQueryChange?.(e.target.value);
        }}
        onKeyDown={onKeyDown}
        placeholder="Search lessons, e.g. “subnet mask” or “diode”"
        className="w-full rounded-[var(--radius-md)] border border-card-border bg-card px-4 py-3 text-base text-heading placeholder:text-secondary focus:border-accent focus:outline-none focus-visible:outline-2"
      />

      <div className="mt-3" aria-live="polite">
        {status === "loading" && <p className="px-1 py-3 text-sm text-secondary">Loading search…</p>}
        {status === "error" && (
          <p className="px-1 py-3 text-sm text-error">Search couldn’t load. Check your connection and try again.</p>
        )}
        {status === "ready" && query.trim() !== "" && results.length === 0 && (
          <p className="px-1 py-3 text-sm text-secondary">No lessons match “{query}”. Try a shorter or different word.</p>
        )}
        {status === "ready" && query.trim() === "" && (
          <p className="px-1 py-3 text-sm text-secondary">Type to search every lesson by title, topic or content.</p>
        )}
        {results.length > 0 && (
          <>
            <p className="sr-only">{results.length} results</p>
            <ul id="lesson-search-results" role="listbox" aria-label="Search results" className="space-y-1.5">
              {results.map((r, i) => (
                <li key={r.id} role="option" aria-selected={i === active}>
                  <Link
                    id={`search-result-${i}`}
                    href={r.href}
                    onClick={onNavigate}
                    onMouseEnter={() => setActive(i)}
                    className={`block rounded-[var(--radius-md)] border px-4 py-3 transition-colors ${
                      i === active ? "border-accent bg-accent-bg" : "border-card-border bg-card hover:border-accent"
                    }`}
                  >
                    <span className="block text-xs text-secondary">
                      {r.course} › {r.module}
                    </span>
                    <span className="block font-medium text-heading">{r.title}</span>
                    <span className="mt-0.5 line-clamp-2 block text-sm text-body">{r.summary}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
