import { describe, expect, it } from "vitest";
import {
  CALC_TRICKS,
  CALC_TRICK_TOPICS,
  findTrick,
  tricksForTopic,
} from "@/lib/linearAlgebra/calculatorTricks";
import {
  INITIAL_SCREEN,
  KEYS,
  KEYPAD_ROWS,
  KEY_ROWS,
  screenText,
  type CalcKeyId,
} from "@/lib/linearAlgebra/calculatorModel";
import { LA_QUESTIONS } from "@/lib/linearAlgebra/practiceBank";

const keyIds = new Set<CalcKeyId>(KEY_ROWS.flat());

describe("calculator model", () => {
  it("lays every key out exactly once and gives it a label", () => {
    const laidOut = KEY_ROWS.flat();
    expect(new Set(laidOut).size).toBe(laidOut.length);
    expect(laidOut.length).toBe(Object.keys(KEYS).length);
    for (const id of laidOut) {
      expect(KEYS[id].primary.length).toBeGreaterThan(0);
    }
  });

  it("matches the fx-991EX six-column function block and five-column number pad", () => {
    expect(KEYPAD_ROWS.map((row) => row.columns)).toEqual([6, 6, 6, 6, 6, 6, 5, 5, 5, 5]);
    expect(KEY_ROWS.map((row) => row.length)).toEqual([5, 6, 1, 6, 6, 6, 5, 5, 5, 5]);
    expect(KEY_ROWS.flat()).toHaveLength(50);
  });

  it("uses the labels printed on the fx-991EX keycaps", () => {
    expect(KEYS.optn.shift).toBe("QR");
    expect(KEYS.menu.shift).toBe("SETUP");
    expect(KEYS.power.primary).toBe("x^□");
    expect(KEYS.power.shift).toBe("√□");
    expect(KEYS.ans.shift).toBe("%");
    expect(KEYS.sto.primary).toBe("STO");
    expect(KEYS.sto.shift).toBe("RECALL");
    expect(KEYS.lparen.shift).toBe("Abs");
    expect(KEYS.degmin.alpha).toBe("B");
    expect(KEYS.mplus.primary).toBe("M+");
  });

  it("has a readable on and initial screen", () => {
    expect(screenText(INITIAL_SCREEN)).toContain("0");
    expect(INITIAL_SCREEN.modeLabel).toBe("COMP");
  });
});

describe("fx-991EX walkthroughs", () => {
  it("uses unique ids and covers every topic", () => {
    const ids = CALC_TRICKS.map((trick) => trick.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const topic of CALC_TRICK_TOPICS) {
      expect(tricksForTopic(topic).length).toBeGreaterThan(0);
    }
  });

  it("only references keys that exist on the keypad", () => {
    for (const trick of CALC_TRICKS) {
      for (const step of trick.steps) {
        expect(step.keys.length).toBeGreaterThan(0);
        for (const key of step.keys) {
          expect(keyIds.has(key)).toBe(true);
        }
      }
    }
  });

  it("only references question-bank ids that exist", () => {
    const bank = new Set(LA_QUESTIONS.map((question) => question.id));
    for (const trick of CALC_TRICKS) {
      for (const id of trick.questionIds) {
        expect(bank.has(id), `${trick.id} references missing question ${id}`).toBe(true);
      }
    }
  });

  it("gives every step a narration and every walkthrough an answer", () => {
    for (const trick of CALC_TRICKS) {
      expect(trick.steps.length).toBeGreaterThan(2);
      expect(trick.answer.length).toBeGreaterThan(5);
      expect(trick.prompt.length).toBeGreaterThan(5);
      expect(trick.intro.length).toBeGreaterThan(20);
      for (const step of trick.steps) {
        expect(step.narration.length).toBeGreaterThan(10);
        expect(screenText(step.screen).length).toBeGreaterThan(0);
      }
    }
  });

  it("ends each walkthrough on a result or matrix result", () => {
    for (const trick of CALC_TRICKS) {
      const last = trick.steps[trick.steps.length - 1];
      const kinds = last.screen.blocks.map((block) => block.kind);
      expect(
        kinds.some((kind) => kind === "result" || kind === "matrixResult" || kind === "matrix" || kind === "text"),
        `${trick.id} does not end on a visible result`
      ).toBe(true);
    }
  });

  it("resolves tricks by id", () => {
    for (const trick of CALC_TRICKS) {
      expect(findTrick(trick.id)?.id).toBe(trick.id);
    }
    expect(findTrick("does-not-exist")).toBeUndefined();
  });
});

describe("the calculator arithmetic agrees with the course", () => {
  it("solves the lecture 3×3 system", () => {
    const trick = findTrick("gauss-3x3")!;
    const last = trick.steps[trick.steps.length - 1];
    expect(screenText(last.screen)).toContain("−1/2");
    expect(screenText(last.screen)).toContain("1/2");
    expect(trick.answer).toContain("−½");
  });

  it("checks the determinant and inverse values", () => {
    expect(screenText(findTrick("det-3x3")!.steps.at(-1)!.screen)).toContain("10");
    const inverse = findTrick("inverse-2x2")!;
    expect(screenText(inverse.steps.at(-1)!.screen)).toContain("3/2");
    expect(screenText(inverse.steps.at(-1)!.screen)).toContain("−1/2");
  });

  it("produces the Doolittle and Crout factors", () => {
    const doolittle = findTrick("lu-doolittle")!;
    expect(doolittle.answer).toContain("[[1, 0, 0], [2, 1, 0], [4, 3, 1]]");
    expect(doolittle.answer).toContain("[[2, 1, 1], [0, 1, 1], [0, 0, 2]]");
    const crout = findTrick("crout-lu")!;
    expect(crout.answer).toContain("[[2,0,0],[4,1,0],[8,3,2]]");
    expect(crout.answer).toContain("[[1,1/2,1/2],[0,1,1],[0,0,1]]");
  });

  it("finishes the LU solve at x₁ = 8/11", () => {
    const trick = findTrick("lu-solve")!;
    expect(screenText(trick.steps.at(-1)!.screen)).toContain("8/11");
  });

  it("checks the Cholesky factor and QR determinant", () => {
    expect(findTrick("cholesky-2x2")!.answer).toContain("[[2, 1], [0, 3]]");
    expect(findTrick("qr-det")!.answer).toContain("= 9");
    expect(findTrick("qr-det")!.steps.at(-1)!.screen.blocks.some((block) => block.kind === "result" && block.items.some((item) => item.value === "9"))).toBe(true);
  });

  it("fits the Group 9 least-squares line", () => {
    const trick = findTrick("least-squares")!;
    expect(trick.answer).toContain("y = 0.8x + 2.2");
    expect(trick.answer).toContain("0.9412");
    const regression = trick.steps.find((step) => step.screen.blocks.some((block) => block.kind === "result" && block.items.some((item) => item.label === "b")));
    expect(regression).toBeTruthy();
  });

  it("gets the singular values and the orthogonal vector pair", () => {
    expect(findTrick("svd-values")!.answer).toContain("largest is 4");
    expect(findTrick("vector-dot")!.answer).toContain("u and w are orthogonal");
  });

  it("has the corrected QR radicands in the practice bank", () => {
    const question = LA_QUESTIONS.find((item) => item.id === "qr-det")!;
    expect(question.question).toContain("√(90/11)");
    expect(question.question).toContain("√(9/10)");
    expect(question.acceptableAnswers).toEqual(["9"]);
  });
});
