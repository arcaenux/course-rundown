"use client";

import { AnimatePresence } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import StepControls from "@/components/anim/StepControls";
import { detSteps, gaussianSteps, inverseSteps, rrefSteps } from "@/lib/linearAlgebra/elimination";
import { choleskySteps, luMethod, qrSteps, svdSteps } from "@/lib/linearAlgebra/decomposition";
import { fmt, parseRat } from "@/lib/linearAlgebra/rational";
import { matParse, vecParse } from "@/lib/linearAlgebra/matrix";
import SolutionStepView from "./SolutionStepView";
import type { MethodResult } from "@/lib/linearAlgebra/types";

export type WorkbenchMethod =
  | "gaussian"
  | "rref"
  | "det"
  | "inverse"
  | "doolittle"
  | "crout"
  | "plu"
  | "cholesky"
  | "qr"
  | "svd";

const META: Record<WorkbenchMethod, { label: string; needsVector: boolean; square: boolean }> = {
  gaussian: { label: "Gaussian elimination", needsVector: true, square: true },
  rref: { label: "Gauss-Jordan", needsVector: true, square: true },
  det: { label: "Determinant", needsVector: false, square: true },
  inverse: { label: "Inverse", needsVector: false, square: true },
  doolittle: { label: "Doolittle LU", needsVector: true, square: true },
  crout: { label: "Crout LU", needsVector: true, square: true },
  plu: { label: "LU with partial pivoting", needsVector: true, square: true },
  cholesky: { label: "Cholesky", needsVector: true, square: true },
  qr: { label: "QR", needsVector: true, square: true },
  svd: { label: "SVD", needsVector: false, square: false },
};

function compute(method: WorkbenchMethod, rows: string[][], bRows: string[]): MethodResult {
  const A = matParse(rows);
  if (!A) throw new Error("Every entry must be an integer, fraction (such as 3/4) or decimal.");
  const isSquare = A.length === A[0].length;
  if (META[method].square && !isSquare) throw new Error("This method needs a square matrix.");
  const hasB = bRows.some((v) => v.trim() !== "");
  const b = hasB ? vecParse(bRows) : null;
  if (hasB && !b) throw new Error("The right-hand side contains an entry that is not a number.");
  if (META[method].needsVector && (!b || b.length !== A.length)) {
    throw new Error("Fill in the right-hand side vector b with one value per row.");
  }
  switch (method) {
    case "gaussian":
      return gaussianSteps(A, b!);
    case "rref":
      return rrefSteps(A, b!);
    case "det":
      return detSteps(A);
    case "inverse":
      return inverseSteps(A);
    case "doolittle":
      return luMethod(A, b ?? undefined, "doolittle");
    case "crout":
      return luMethod(A, b ?? undefined, "crout");
    case "plu":
      return luMethod(A, b ?? undefined, "plu");
    case "cholesky":
      return choleskySteps(A, b ?? undefined);
    case "qr":
      return qrSteps(A, b ?? undefined);
    case "svd":
      return svdSteps(A);
  }
}

function InputCell({
  value,
  onChange,
  label,
  tone = "matrix",
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  tone?: "matrix" | "vector";
}) {
  const bad = value.trim() !== "" && !parseRat(value);
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      spellCheck={false}
      inputMode="text"
      className={`w-[4.6rem] rounded-md border bg-card px-1 py-1 text-center font-mono text-sm text-heading outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20 ${
        bad ? "border-error text-error" : tone === "vector" ? "border-card-border" : "border-card-border"
      }`}
    />
  );
}

/**
 * An editable matrix method lab: change any number, press Solve, then reveal
 * one animated step at a time (or play the whole solution).
 */
export default function Workbench({
  method,
  initial,
  vector,
  title,
  note,
  maxSize = 5,
}: {
  method: WorkbenchMethod;
  initial: string[][];
  vector?: string[];
  title?: string;
  note?: string;
  maxSize?: number;
}) {
  const meta = META[method];
  const n0 = initial.length;
  const [n, setN] = useState(n0);
  const [rows, setRows] = useState<string[][]>(initial.map((r) => [...r]));
  const [b, setB] = useState<string[]>(
    meta.needsVector ? vector ?? Array.from({ length: n0 }, () => "0") : Array.from({ length: n0 }, () => "")
  );
  const [revealed, setRevealed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const computed = useMemo(() => {
    try {
      const result = compute(method, rows, b);
      return { ...result, error: false as const };
    } catch (error) {
      return {
        steps: [],
        answer: error instanceof Error ? error.message : "Could not compute this example.",
        error: true as const,
      };
    }
  }, [method, rows, b]);

  useEffect(() => {
    if (!playing) return;
    const last = Math.max(0, computed.steps.length - 1);
    const id = window.setInterval(() => {
      setIndex((i) => {
        const next = Math.min(last, i + 1);
        if (next >= last) setPlaying(false);
        return next;
      });
    }, 1400);
    return () => window.clearInterval(id);
  }, [playing, computed.steps.length]);

  const steps = computed.steps;
  const safeIndex = steps.length ? Math.min(index, steps.length - 1) : 0;

  function resize(next: number) {
    if (next < 2 || next > maxSize) return;
    setRows((old) => {
      const copy = old.map((r) => [...r]);
      while (copy.length < next) copy.push(Array.from({ length: next }, (_, j) => (j === copy.length ? "1" : "0")));
      while (copy.length > next) copy.pop();
      for (let i = 0; i < copy.length; i++) {
        while (copy[i].length < next) copy[i].push("0");
        while (copy[i].length > next) copy[i].pop();
      }
      return copy;
    });
    setB((old) => {
      const copy = [...old];
      while (copy.length < next) copy.push("0");
      while (copy.length > next) copy.pop();
      return copy;
    });
    setN(next);
    setRevealed(false);
    setPlaying(false);
    setIndex(0);
  }

  function setCell(i: number, j: number, value: string) {
    setRows((old) => old.map((row, r) => (r === i ? row.map((c, c2) => (c2 === j ? value : c)) : row)));
    setPlaying(false);
  }

  function solve() {
    setRevealed(true);
    setShowAll(false);
    setIndex(0);
    setPlaying(false);
  }

  function reset() {
    setN(n0);
    setRows(initial.map((r) => [...r]));
    setB(meta.needsVector ? vector ?? Array.from({ length: n0 }, () => "0") : Array.from({ length: n0 }, () => ""));
    setRevealed(false);
    setShowAll(false);
    setPlaying(false);
    setIndex(0);
  }

  const sizeLabel = method === "inverse" || method === "det" || method === "svd" ? "matrix" : "system";

  return (
    <section className="not-prose my-6 overflow-hidden rounded-[var(--radius-lg)] border border-card-border bg-muted/60">
      <div className="flex flex-wrap items-center gap-3 border-b border-card-border bg-card px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">Interactive workbench</p>
          <h3 className="text-base font-semibold text-heading">{title ?? meta.label}</h3>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-secondary">Size</span>
          <button
            type="button"
            onClick={() => resize(n - 1)}
            disabled={n <= 2}
            aria-label="Remove last row and column"
            className="h-7 w-7 rounded-md border border-card-border bg-card font-semibold text-heading disabled:opacity-40"
          >
            −
          </button>
          <span className="w-4 text-center font-mono text-heading">{n}</span>
          <button
            type="button"
            onClick={() => resize(n + 1)}
            disabled={n >= maxSize}
            aria-label="Add a row and column"
            className="h-7 w-7 rounded-md border border-card-border bg-card font-semibold text-heading disabled:opacity-40"
          >
            +
          </button>
          <button type="button" onClick={reset} className="ml-2 rounded-md px-2 py-1 font-medium text-accent hover:underline">
            Reset
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-6">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">
              Coefficient matrix A ({n}×{n})
            </p>
            <div className="space-y-1.5">
              {rows.map((row, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <span className="w-7 shrink-0 font-mono text-xs text-secondary">R{i + 1}</span>
                  {row.map((cell, j) => (
                    <InputCell key={j} value={cell} onChange={(v) => setCell(i, j, v)} label={`A row ${i + 1} column ${j + 1}`} />
                  ))}
                </div>
              ))}
            </div>
          </div>

          {meta.needsVector && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">Right-hand side b</p>
              <div className="space-y-1.5">
                {b.map((cell, i) => (
                  <div key={i}>
                    <InputCell
                      value={cell}
                      onChange={(v) => {
                        setB((old) => old.map((c, j) => (j === i ? v : c)));
                        setPlaying(false);
                      }}
                      label={`b row ${i + 1}`}
                      tone="vector"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={solve}
            className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            {revealed ? "Update solution" : "Reveal solution"}
          </button>
          {revealed && steps.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setShowAll((v) => !v);
                setPlaying(false);
              }}
              className="rounded-full border border-card-border bg-card px-4 py-2 text-sm font-medium text-heading transition-colors hover:border-accent"
            >
              {showAll ? "Step through" : "Show all steps"}
            </button>
          )}
          <span className="text-xs text-secondary">{sizeLabel} inputs accept fractions and decimals.</span>
        </div>

        {revealed && (
          <div className="space-y-3">
            <div
              className={`rounded-[var(--radius-md)] border px-4 py-3 ${
                computed.error ? "border-error bg-error/10" : "border-success bg-success/10"
              }`}
              role="status"
            >
              <p className={`text-xs font-semibold uppercase tracking-wider ${computed.error ? "text-error" : "text-success"}`}>
                {computed.error ? "Could not solve" : "Answer"}
              </p>
              <p className="mt-0.5 break-words text-sm font-medium text-heading">{computed.answer}</p>
            </div>

            {steps.length > 0 && !showAll && (
              <>
                <AnimatePresence mode="wait" initial={false}>
                  <SolutionStepView key={safeIndex} step={steps[safeIndex]} index={safeIndex} total={steps.length} />
                </AnimatePresence>
                <StepControls
                  step={safeIndex}
                  total={steps.length}
                  onStep={(next) => {
                    setIndex(Math.max(0, Math.min(steps.length - 1, next)));
                    setPlaying(false);
                  }}
                  playing={playing}
                  onPlay={() => {
                    if (safeIndex >= steps.length - 1) setIndex(0);
                    setPlaying((v) => !v);
                  }}
                  onReplay={() => {
                    setIndex(0);
                    setPlaying(true);
                  }}
                />
              </>
            )}

            {steps.length > 0 && showAll && (
              <div className="space-y-2">
                {steps.map((step, i) => (
                  <SolutionStepView key={i} step={step} index={i} total={steps.length} />
                ))}
              </div>
            )}
          </div>
        )}

        {note && <p className="text-xs leading-relaxed text-secondary">{note}</p>}
      </div>
    </section>
  );
}

/** Small helper used in prose to show a fraction next to a lab. */
export function fraction(n: number, d: number) {
  return fmt({ n, d });
}
