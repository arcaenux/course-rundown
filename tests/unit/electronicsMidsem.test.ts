import { describe, expect, it } from "vitest";
import { electronicsPastPaper } from "@/lib/electronics/pastPaper";
import { ELECTRONICS_MIDSEM_TOPICS, electronicsMidsemQuestions, electronicsWrittenQuestions } from "@/lib/electronics/midsemQuestions";

describe("electronics midsem and test questions", () => {
  it("has unique ids that don't clash with the end-of-semester set", () => {
    const ids = [...electronicsMidsemQuestions, ...electronicsPastPaper].map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every question at least two options and a valid answer", () => {
    for (const q of electronicsMidsemQuestions) {
      expect(q.options.length, q.id).toBeGreaterThanOrEqual(2);
      expect(q.correctIndex, q.id).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex, q.id).toBeLessThan(q.options.length);
      expect(q.explanation.length, q.id).toBeGreaterThan(20);
    }
  });

  it("lists exactly the topics its questions use", () => {
    const used = new Set(electronicsMidsemQuestions.map((q) => q.topic));
    expect(ELECTRONICS_MIDSEM_TOPICS.map((t) => t.id).sort()).toEqual([...used].sort());
  });

  it("works the six diode-bias cases from the anode and cathode voltages", () => {
    const forward = electronicsMidsemQuestions
      .filter((q) => q.id.startsWith("elec-ms-bias-"))
      .map((q) => q.options[q.correctIndex] === "Forward biased");
    expect(forward).toEqual([false, false, false, true, true, false]);
  });

  it("has a model answer for every written question", () => {
    for (const w of electronicsWrittenQuestions) expect(w.answer.length, w.id).toBeGreaterThan(0);
  });
});
