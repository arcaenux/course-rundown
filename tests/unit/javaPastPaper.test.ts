import { describe, expect, it } from "vitest";
import { JAVA_PAST_TOPICS, javaPastPaper, javaWrittenQuestions } from "@/lib/java/pastPaper";

describe("Java past paper", () => {
  it("has unique ids", () => {
    const ids = javaPastPaper.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every question at least two options, a valid answer and an explanation", () => {
    for (const q of javaPastPaper) {
      expect(q.options.length, q.id).toBeGreaterThanOrEqual(2);
      expect(q.correctIndex, q.id).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex, q.id).toBeLessThan(q.options.length);
      expect(q.explanation.length, q.id).toBeGreaterThan(20);
    }
  });

  it("lists exactly the topics its questions use", () => {
    const used = new Set(javaPastPaper.map((q) => q.topic));
    expect(JAVA_PAST_TOPICS.map((t) => t.id).sort()).toEqual([...used].sort());
  });

  it("covers questions 10-13 and 30-70 of the paper", () => {
    const numbers = javaPastPaper.map((q) => Number(q.source.originalNumber));
    const expected = [10, 11, 12, 13, ...Array.from({ length: 41 }, (_, i) => 30 + i)];
    expect(numbers).toEqual(expected);
  });

  it("gives the Section B Q1 outputs that the program really prints", () => {
    const outputs = javaWrittenQuestions[0].parts.map((p) => p.output?.split("\n").at(-1));
    expect(outputs.slice(1)).toEqual(["230", "220", "35"]);
  });
});
