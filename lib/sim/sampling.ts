/**
 * Sampling model for the Central Limit Theorem simulation. Three populations
 * with deliberately different shapes, a seeded random number generator (so the
 * same seed reproducible in tests), and helpers for histograms.
 */

export type PopulationId = "uniform" | "skewed" | "bimodal";

export type PopulationInfo = {
  id: PopulationId;
  label: string;
  short: string;
  mean: number;
  sd: number;
  /** Range drawn at n = 1. */
  domain: [number, number];
};

const UNIFORM_SD = 1 / Math.sqrt(12);
// 0.5 N(0.25, 0.06) + 0.5 N(0.75, 0.06)
const BIMODAL_SD = Math.sqrt(0.5 * 0.06 ** 2 + 0.5 * 0.06 ** 2 + 0.25 ** 2 * 0.5 + 0.25 ** 2 * 0.5);

export const POPULATIONS: Record<PopulationId, PopulationInfo> = {
  uniform: {
    id: "uniform",
    label: "Uniform",
    short: "Flat",
    mean: 0.5,
    sd: UNIFORM_SD,
    domain: [0, 1],
  },
  skewed: {
    id: "skewed",
    label: "Skewed (exponential)",
    short: "Skewed",
    mean: 1,
    sd: 1,
    domain: [0, 4],
  },
  bimodal: {
    id: "bimodal",
    label: "Bimodal",
    short: "Two peaks",
    mean: 0.5,
    sd: BIMODAL_SD,
    domain: [0, 1],
  },
};

export function populationInfo(id: PopulationId): PopulationInfo {
  return POPULATIONS[id];
}

/** Small, fast, seeded PRNG. Good enough to make the demos repeatable. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal from two uniforms (Box-Muller). */
export function standardNormal(rand: () => number): number {
  const u = Math.max(rand(), Number.EPSILON);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function samplePopulation(id: PopulationId, rand: () => number): number {
  switch (id) {
    case "uniform":
      return rand();
    case "skewed":
      return -Math.log(Math.max(Number.EPSILON, 1 - rand()));
    case "bimodal":
      return (rand() < 0.5 ? 0.25 : 0.75) + 0.06 * standardNormal(rand);
  }
}

export function meanOf(values: number[]): number {
  if (values.length === 0) return 0;
  let total = 0;
  for (const value of values) total += value;
  return total / values.length;
}

export function sampleMeans(id: PopulationId, sampleSize: number, count: number, rand: () => number): number[] {
  const means: number[] = [];
  for (let i = 0; i < count; i++) {
    let total = 0;
    for (let j = 0; j < sampleSize; j++) total += samplePopulation(id, rand);
    means.push(total / sampleSize);
  }
  return means;
}

/**
 * The visible range of the histogram. For a single draw it is the population's
 * own range; as n grows it narrows around the mean so the pile-up stays visible.
 */
export function domainFor(id: PopulationId, sampleSize: number, bins: number): [number, number] {
  const population = POPULATIONS[id];
  if (sampleSize <= 1) return population.domain;
  const reach = Math.min(population.mean - population.domain[0], population.domain[1] - population.mean);
  const half = Math.min(Math.max((3.4 * population.sd) / Math.sqrt(sampleSize), 0.015), reach);
  const width = 2 * half;
  // Snap to a tidy bin width so labels do not jitter.
  const binWidth = width / bins;
  const mid = Math.round(population.mean / binWidth) * binWidth;
  return [mid - width / 2, mid + width / 2];
}

export function binCounts(values: number[], domain: [number, number], bins: number): number[] {
  const counts = new Array<number>(bins).fill(0);
  const [min, max] = domain;
  const span = max - min;
  if (span <= 0) return counts;
  for (const value of values) {
    const index = Math.floor(((value - min) / span) * bins);
    counts[Math.min(bins - 1, Math.max(0, index))] += 1;
  }
  return counts;
}

export function standardError(populationSd: number, sampleSize: number): number {
  return populationSd / Math.sqrt(sampleSize);
}

/** Sample standard deviation (n − 1 denominator). */
export function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = meanOf(values);
  let total = 0;
  for (const value of values) total += (value - mean) ** 2;
  return Math.sqrt(total / (values.length - 1));
}

export function normalPdf(x: number, mean: number, sd: number): number {
  if (sd <= 0) return 0;
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}
