import { describe, expect, it } from "vitest";
import { formatDensity, intrinsicConcentration } from "@/lib/sim/semiconductor";
import { builtInPotential, depletionWidth, junctionState } from "@/lib/sim/pnJunction";
import { dopingState, intrinsicState } from "@/lib/sim/doping";
import {
  POPULATIONS,
  binCounts,
  domainFor,
  meanOf,
  mulberry32,
  normalPdf,
  sampleMeans,
  standardDeviation,
  standardError,
} from "@/lib/sim/sampling";

describe("silicon constants", () => {
  it("gives the room-temperature intrinsic concentration from the course", () => {
    expect(intrinsicConcentration(300)).toBeCloseTo(1.5e10, -6);
  });

  it("roughly triples nothing: a 60 K rise multiplies ni² by about 2300", () => {
    const ratio = (intrinsicConcentration(360) / intrinsicConcentration(300)) ** 2;
    expect(ratio).toBeGreaterThan(2000);
    expect(ratio).toBeLessThan(2800);
  });

  it("formats densities with superscripts", () => {
    expect(formatDensity(1.5e15)).toBe("1.5 × 10¹⁵");
    expect(formatDensity(2.25e5)).toBe("2.3 × 10⁵");
  });
});

describe("p–n junction model", () => {
  const na = 1e16;
  const nd = 1e16;

  it("has a built-in potential in the silicon range", () => {
    const vbi = builtInPotential(na, nd);
    expect(vbi).toBeGreaterThan(0.65);
    expect(vbi).toBeLessThan(0.75);
  });

  it("gives a depletion width in the 0.1–1 µm range at equilibrium", () => {
    const width = depletionWidth(na, nd, 0);
    expect(width).toBeGreaterThan(0.1);
    expect(width).toBeLessThan(1);
  });

  it("narrows under forward bias and widens under reverse bias", () => {
    const equilibrium = depletionWidth(na, nd, 0);
    expect(depletionWidth(na, nd, 0.3)).toBeLessThan(equilibrium);
    expect(depletionWidth(na, nd, -5)).toBeGreaterThan(equilibrium);
  });

  it("closes the depletion region once the bias reaches the barrier", () => {
    const vbi = builtInPotential(na, nd);
    expect(depletionWidth(na, nd, vbi + 0.01)).toBe(0);
    expect(junctionState({ bias: vbi + 0.05 }).regime).toBe("conducting");
  });

  it("labels the regimes", () => {
    expect(junctionState({ bias: 0 }).regime).toBe("equilibrium");
    expect(junctionState({ bias: 0.2 }).regime).toBe("forward");
    expect(junctionState({ bias: -1 }).regime).toBe("reverse");
  });

  it("reports a peak field that grows with reverse bias", () => {
    expect(junctionState({ bias: -3 }).peakFieldKvPerCm).toBeGreaterThan(junctionState({ bias: 0 }).peakFieldKvPerCm);
  });
});

describe("doping model", () => {
  it("keeps the mass-action law in both material types", () => {
    for (const type of ["n", "p"] as const) {
      const state = dopingState({ type, doping: 1e16, temperature: 300 });
      expect(state.electrons * state.holes).toBeCloseTo(state.ni ** 2, -3);
    }
  });

  it("matches the worked example: 1e15 donors leave ~2.25e5 holes", () => {
    const state = dopingState({ type: "n", doping: 1e15, temperature: 300 });
    expect(state.electrons / 1e15).toBeCloseTo(1, 4);
    expect(state.holes / 2.25e5).toBeCloseTo(1, 1);
    expect(state.majorityCarrier).toBe("electron");
  });

  it("has equal carriers when intrinsic", () => {
    const state = intrinsicState(300);
    expect(state.electrons).toBe(state.holes);
    expect(state.electrons).toBeCloseTo(state.ni, 6);
    expect(state.intrinsicShare).toBe(1);
  });

  it("approaches intrinsic behaviour when heated", () => {
    const cool = dopingState({ type: "n", doping: 1e14, temperature: 300 });
    const hot = dopingState({ type: "n", doping: 1e14, temperature: 650 });
    expect(cool.intrinsicShare).toBeLessThan(0.01);
    expect(hot.intrinsicShare).toBeGreaterThan(0.5);
  });
});

describe("sampling model", () => {
  it("is deterministic for a seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("reproduces the population mean and standard error of the mean", () => {
    const means = sampleMeans("uniform", 9, 4000, mulberry32(7));
    expect(meanOf(means)).toBeGreaterThan(0.48);
    expect(meanOf(means)).toBeLessThan(0.52);
    const expected = standardError(POPULATIONS.uniform.sd, 9);
    expect(Math.abs(standardDeviation(means) - expected)).toBeLessThan(0.02);
  });

  it("gets a wider spread with smaller samples", () => {
    const small = sampleMeans("skewed", 2, 3000, mulberry32(9));
    const large = sampleMeans("skewed", 40, 3000, mulberry32(9));
    expect(standardDeviation(small)).toBeGreaterThan(standardDeviation(large) * 3);
  });

  it("keeps every draw in the histogram", () => {
    const means = sampleMeans("bimodal", 5, 500, mulberry32(3));
    const counts = binCounts(means, [0, 1], 10);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(means.length);
  });

  it("narrows the visible domain as n grows", () => {
    const one = domainFor("uniform", 1, 18);
    const fifty = domainFor("uniform", 50, 18);
    expect(fifty[1] - fifty[0]).toBeLessThan((one[1] - one[0]) / 3);
  });

  it("has a normal density that peaks at the mean", () => {
    expect(normalPdf(0, 0, 1)).toBeGreaterThan(normalPdf(1, 0, 1));
    expect(normalPdf(0, 0, 1)).toBeCloseTo(0.3989, 3);
  });
});
