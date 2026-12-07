import MiniSearch from "minisearch";

export type SearchDoc = {
  id: string;
  href: string;
  title: string;
  summary: string;
  course: string;
  module: string;
  tags: string;
  headings: string;
  text: string;
};

export type SearchHit = SearchDoc & { score: number };

const fields = ["title", "summary", "headings", "tags", "text", "course", "module"];

/** Builds the search engine. Title and headings count most, body text least. */
export function createSearch(docs: SearchDoc[]) {
  const engine = new MiniSearch<SearchDoc>({
    fields,
    storeFields: ["href", "title", "summary", "course", "module"],
    searchOptions: {
      boost: { title: 4, headings: 2.5, tags: 2, summary: 1.5, course: 1, module: 1, text: 0.6 },
      prefix: true,
      fuzzy: 0.2,
      combineWith: "AND",
    },
  });
  engine.addAll(docs);
  return (query: string, limit = 20): SearchHit[] => {
    const q = query.trim();
    if (!q) return [];
    return engine.search(q).slice(0, limit) as unknown as SearchHit[];
  };
}

let cached: Promise<(q: string, limit?: number) => SearchHit[]> | null = null;

/** Fetches /search-index.json once per page load and returns a ready search function. */
export function loadSearch() {
  if (!cached) {
    cached = fetch("/search-index.json")
      .then((r) => {
        if (!r.ok) throw new Error(`Search index failed to load (${r.status})`);
        return r.json() as Promise<SearchDoc[]>;
      })
      .then(createSearch)
      .catch((e) => {
        cached = null; // allow a retry next time
        throw e;
      });
  }
  return cached;
}
