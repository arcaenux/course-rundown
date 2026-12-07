import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { createSearch, type SearchDoc } from "@/lib/search";

const docs: SearchDoc[] = JSON.parse(fs.readFileSync("public/search-index.json", "utf8"));
const search = createSearch(docs);

describe("lesson search", () => {
  it("indexes every lesson", () => {
    expect(docs.length).toBeGreaterThan(70);
    for (const d of docs) expect(d.href).toMatch(/^\/courses\//);
  });

  it("ranks a title match first", () => {
    expect(search("ideal diode")[0].href).toBe("/courses/electronics/diodes/ideal-diode");
  });

  it("finds words in headings and body text", () => {
    expect(search("avalanche").map((h) => h.href)).toContain("/courses/electronics/pn-junction/biasing-and-breakdown");
    expect(search("subnet").some((h) => h.href.startsWith("/courses/networking/"))).toBe(true);
  });

  it("matches prefixes and small typos", () => {
    expect(search("rectif").map((h) => h.href)).toContain("/courses/electronics/diode-applications/rectifiers");
    expect(search("polymorphsm").map((h) => h.href)).toContain("/courses/cpp/object-oriented-programming/polymorphism");
  });

  it("returns nothing for an empty query and respects the limit", () => {
    expect(search("   ")).toEqual([]);
    expect(search("the", 3).length).toBeLessThanOrEqual(3);
  });
});
