"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import SearchResults from "@/components/search/SearchResults";

function Inner() {
  const params = useSearchParams();
  const router = useRouter();
  return (
    <SearchResults
      autoFocus
      initialQuery={params.get("q") ?? ""}
      // Keep ?q= in the URL so a search can be shared or bookmarked.
      onQueryChange={(q) => router.replace(q ? `/search?q=${encodeURIComponent(q)}` : "/search", { scroll: false })}
    />
  );
}

export default function SearchPageClient() {
  return (
    <Suspense fallback={<p className="text-sm text-secondary">Loading search…</p>}>
      <Inner />
    </Suspense>
  );
}
