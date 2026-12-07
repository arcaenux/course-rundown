import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { legacyRedirects } from "@/lib/content/legacyRedirects";
import { getCourse } from "@/lib/content/manifest";

// Resolves a destination to the file that serves it, so a typo in a redirect fails here.
function servesPage(url: string) {
  const parts = url.split("/").filter(Boolean); // ["courses", course, ...]
  if (parts.length === 2) return !!getCourse(parts[1]);
  return fs.existsSync(path.join("app", "(site)", ...parts, "page.tsx"));
}

describe("legacy URL redirects", () => {
  it("are all permanent and unique", () => {
    const sources = legacyRedirects.map((r) => r.source);
    expect(new Set(sources).size).toBe(sources.length);
    for (const r of legacyRedirects) expect(r.permanent).toBe(true);
  });

  it("cover every CS1 room", () => {
    for (const old of ["/cpp", "/networking", "/econs", "/discrete-maths", "/statistics", "/comm-skills"])
      expect(legacyRedirects.some((r) => r.source === old), old).toBe(true);
  });

  it("point at pages that exist", () => {
    for (const r of legacyRedirects) {
      if (r.destination.includes(":sim")) {
        for (const sim of ["business-cycle", "growth", "output-gap"])
          expect(servesPage(r.destination.replace(":sim", sim)), r.destination).toBe(true);
      } else {
        expect(servesPage(r.destination), r.destination).toBe(true);
      }
    }
  });
});
