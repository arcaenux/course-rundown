import { describe, expect, it } from "vitest";
import { ELECTRONICS_PAST_PAPER_OMITTED, ELECTRONICS_PAST_TOPICS, electronicsPastPaper } from "@/lib/electronics/pastPaper";

describe("electronics past paper", () => {
  it("covers every question on the paper except the ones listed as left out", () => {
    const numbers = electronicsPastPaper.map((q) => Number(q.source.originalNumber));
    const omitted = ELECTRONICS_PAST_PAPER_OMITTED.map((o) => o.number);
    const expected = Array.from({ length: 80 }, (_, i) => i + 1).filter((n) => !omitted.includes(n));
    expect(numbers).toEqual(expected);
  });

  it("has unique ids, four options and a valid answer for every question", () => {
    expect(new Set(electronicsPastPaper.map((q) => q.id)).size).toBe(electronicsPastPaper.length);
    for (const q of electronicsPastPaper) {
      expect(q.options, q.id).toHaveLength(4);
      expect(q.correctIndex, q.id).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex, q.id).toBeLessThan(4);
      expect(q.explanation.length, q.id).toBeGreaterThan(20);
    }
  });

  it("files every question under a known topic, and every topic has questions", () => {
    const ids = ELECTRONICS_PAST_TOPICS.map((t) => t.id);
    for (const q of electronicsPastPaper) expect(ids, q.id).toContain(q.topic);
    for (const id of ids) expect(electronicsPastPaper.some((q) => q.topic === id), id).toBe(true);
  });
});
