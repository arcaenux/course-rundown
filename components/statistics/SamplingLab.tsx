"use client";

import { useCallback, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Slider from "@/components/electronics/Slider";
import { Readout, ReadoutGrid } from "@/components/sim/SimReadout";
import { usePlayback } from "@/components/sim/usePlayback";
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
  type PopulationId,
} from "@/lib/sim/sampling";

const BINS = 18;
const SEED = 20240517;
const MAX_MEANS = 5000;
const AUTO_MS = 140;

const IDS: PopulationId[] = ["uniform", "skewed", "bimodal"];

export default function SamplingLab() {
  const [population, setPopulation] = useState<PopulationId>("skewed");
  const [sampleSize, setSampleSize] = useState(5);
  const [means, setMeans] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const reduceMotion = useReducedMotion();
  const random = useRef(mulberry32(SEED));

  const draw = useCallback(
    (count: number) => {
      setMeans((previous) => {
        const next = previous.concat(sampleMeans(population, sampleSize, count, random.current));
        return next.length > MAX_MEANS ? next.slice(next.length - MAX_MEANS) : next;
      });
    },
    [population, sampleSize]
  );

  usePlayback({ playing, intervalMs: AUTO_MS, onTick: () => draw(1) });

  function reseed() {
    random.current = mulberry32(SEED);
    setMeans([]);
    setPlaying(false);
  }

  function choosePopulation(id: PopulationId) {
    setPopulation(id);
    reseed();
  }

  function chooseSampleSize(size: number) {
    setSampleSize(size);
    reseed();
  }

  const info = POPULATIONS[population];
  const domain = domainFor(population, sampleSize, BINS);
  const counts = binCounts(means, domain, BINS);
  const maxCount = Math.max(1, ...counts);
  const drawn = means.length;
  const observedMean = meanOf(means);
  const observedSe = standardDeviation(means);
  const theorySe = standardError(info.sd, sampleSize);
  const binWidth = (domain[1] - domain[0]) / BINS;

  // The Normal the CLT predicts, scaled to the tallest bar.
  const curve =
    drawn > 0
      ? Array.from({ length: 80 }, (_, i) => {
          const x = domain[0] + (i / 79) * (domain[1] - domain[0]);
          const expected = drawn * binWidth * normalPdf(x, info.mean, theorySe);
          return `${(i / 79) * 100},${(1 - Math.min(1, expected / maxCount)) * 100}`;
        }).join(" ")
      : null;

  const note =
    drawn === 0
      ? "Draw a sample to start building the histogram of sample means."
      : sampleSize === 1
        ? "With n = 1 each draw is one observation, so the bars copy the population shape, skew and all."
        : sampleSize >= 25
          ? `Averages of ${sampleSize} have piled into a bell even though the population is ${info.label.toLowerCase()}. That is the Central Limit Theorem; the spread is about σ/√n = ${theorySe.toFixed(3)}.`
          : `Averages of ${sampleSize} are already narrower and more central. The predicted spread is σ/√n = ${theorySe.toFixed(3)}.`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Population shape">
        {IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={population === id}
            onClick={() => choosePopulation(id)}
            className={`min-h-9 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              population === id
                ? "border-accent bg-accent-bg text-heading"
                : "border-card-border bg-card text-body hover:border-accent"
            }`}
          >
            {POPULATIONS[id].label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-[220px] flex-1">
          <Slider
            label="Sample size n"
            value={sampleSize}
            min={1}
            max={50}
            step={1}
            display={`${sampleSize}`}
            onChange={chooseSampleSize}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => draw(1)}
            className="min-h-9 rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            Draw 1
          </button>
          <button
            type="button"
            onClick={() => draw(25)}
            className="min-h-9 rounded-full border border-card-border bg-card px-3 py-1.5 text-sm font-medium text-body transition-colors hover:border-accent"
          >
            +25
          </button>
          <button
            type="button"
            aria-pressed={playing}
            onClick={() => setPlaying((on) => !on)}
            className={`min-h-9 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              playing ? "border-accent bg-accent-bg text-heading" : "border-card-border bg-card text-body hover:border-accent"
            }`}
          >
            {playing ? "Pause" : "Auto-draw"}
          </button>
          <button
            type="button"
            onClick={() => {
              reseed();
            }}
            className="min-h-9 rounded-full border border-card-border bg-card px-3 py-1.5 text-sm font-medium text-body transition-colors hover:border-accent"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="relative h-44 w-full rounded-[var(--radius-sm)] bg-card p-2" aria-hidden="true">
        <div className="flex h-full items-end gap-[2px]">
          {counts.map((count, i) => (
            <motion.div
              key={i}
              className="flex-1 rounded-t-[2px] bg-accent/80"
              initial={false}
              animate={{ height: `${(count / maxCount) * 100}%` }}
              transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 30 }}
            />
          ))}
        </div>
        {curve ? (
          <svg className="pointer-events-none absolute inset-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)]" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline
              points={curve}
              fill="none"
              stroke="var(--accent-warm)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              strokeDasharray="6 4"
            />
          </svg>
        ) : null}
        {drawn === 0 ? (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-secondary">No samples yet</p>
        ) : null}
      </div>

      <div className="flex justify-between text-xs text-secondary" aria-hidden="true">
        <span>{domain[0].toFixed(2)}</span>
        <span>sample mean →</span>
        <span>{domain[1].toFixed(2)}</span>
      </div>

      <ReadoutGrid>
        <Readout label="Sample means" value={`${drawn}`} hint={drawn >= MAX_MEANS ? `last ${MAX_MEANS} kept` : "each drawn from n values"} />
        <Readout label="Mean of means" value={drawn ? observedMean.toFixed(3) : "—"} hint={`population μ = ${info.mean.toFixed(2)}`} />
        <Readout label="Observed spread" value={drawn > 1 ? observedSe.toFixed(3) : "—"} hint="SD of the means" />
        <Readout label="Predicted σ/√n" value={theorySe.toFixed(3)} hint={`population σ = ${info.sd.toFixed(2)}`} />
      </ReadoutGrid>

      <p className="text-sm text-body">{note}</p>
      <p className="sr-only" role="status">
        {drawn === 0
          ? "No samples yet."
          : `${drawn} sample means. Average ${observedMean.toFixed(3)}. Spread ${observedSe.toFixed(3)}.`}
      </p>
      <p className="text-xs text-secondary" aria-hidden="true">
        Dashed amber curve: the Normal distribution the CLT predicts, with the same mean and standard error.
      </p>
    </div>
  );
}
