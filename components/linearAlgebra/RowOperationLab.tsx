"use client";

import { useMemo, useState } from "react";
import MatrixView from "./MatrixView";
import {
  clone,
  fmtMat,
  matParse,
  solveUnique,
  solutionText,
  splitAugmented,
  type RatMatrix,
} from "@/lib/linearAlgebra/matrix";
import { div, fmt, isZero, mul, parseRat, sub, type Rat } from "@/lib/linearAlgebra/rational";

type Op = "clear" | "scale" | "swap";

type Hint =
  | { kind: "clear"; target: number; source: number; factor: Rat }
  | { kind: "swap"; target: number; source: number }
  | null;

function leadingColumn(row: Rat[]): number {
  for (let j = 0; j < row.length; j++) if (!isZero(row[j])) return j;
  return -1;
}

/** True when each nonzero row starts strictly to the right of the one above it. */
function isEchelon(M: RatMatrix): boolean {
  let previous = -1;
  let sawZero = false;
  for (const row of M) {
    const lead = leadingColumn(row);
    if (lead === -1) {
      sawZero = true;
      continue;
    }
    if (sawZero || lead <= previous) return false;
    previous = lead;
  }
  return true;
}

/** The next elimination move a textbook would make, or null when the matrix is in echelon form. */
function nextHint(M: RatMatrix): Hint {
  const coefficientCols = (M[0]?.length ?? 0) - 1;
  let row = 0;
  for (let col = 0; col < coefficientCols && row < M.length; col++) {
    let pivot = -1;
    for (let r = row; r < M.length; r++) {
      if (!isZero(M[r][col])) {
        pivot = r;
        break;
      }
    }
    if (pivot === -1) continue;
    if (pivot !== row) return { kind: "swap", target: row, source: pivot };
    for (let r = row + 1; r < M.length; r++) {
      if (!isZero(M[r][col])) return { kind: "clear", target: r, source: row, factor: div(M[r][col], M[row][col]) };
    }
    row++;
  }
  return null;
}

function describe(hint: Hint): string {
  if (!hint) return "The matrix is already in row-echelon form.";
  if (hint.kind === "swap") return `Swap R${hint.target + 1} with R${hint.source + 1}.`;
  const k = fmt(hint.factor);
  const sign = hint.factor.n < 0 ? `+ ${fmt({ n: -hint.factor.n, d: hint.factor.d })}` : `− ${k}`;
  return `R${hint.target + 1} ← R${hint.target + 1} ${sign}·R${hint.source + 1}`;
}

function applyHint(M: RatMatrix, hint: Hint): RatMatrix {
  const next = clone(M);
  if (!hint) return next;
  if (hint.kind === "swap") {
    [next[hint.target], next[hint.source]] = [next[hint.source], next[hint.target]];
    return next;
  }
  next[hint.target] = next[hint.target].map((x, j) => sub(x, mul(hint.factor, next[hint.source][j])));
  return next;
}

export default function RowOperationLab({
  initial,
  title = "Row-operation lab",
  note,
}: {
  initial: string[][];
  title?: string;
  note?: string;
}) {
  const start = useMemo<RatMatrix>(() => {
    const parsed = matParse(initial);
    if (!parsed) throw new Error("RowOperationLab needs numeric initial rows");
    return parsed;
  }, [initial]);

  const [current, setCurrent] = useState<RatMatrix>(() => clone(start));
  const [history, setHistory] = useState<{ label: string; matrix: RatMatrix }[]>([]);
  const [op, setOp] = useState<Op>("clear");
  const [target, setTarget] = useState(1);
  const [source, setSource] = useState(0);
  const [factor, setFactor] = useState("1");
  const [message, setMessage] = useState<string | null>(null);

  const n = current.length;
  const k = parseRat(factor);
  const valid = op === "swap" ? target !== source : k !== null && (op === "scale" || target !== source);

  const echelon = isEchelon(current);
  const solved = useMemo(() => {
    if (!echelon) return null;
    const { A, b } = splitAugmented(current);
    return solveUnique(A, b);
  }, [current, echelon]);

  const hint = nextHint(current);

  function push(label: string, next: RatMatrix) {
    setHistory((h) => [...h, { label, matrix: current }]);
    setCurrent(next);
    setMessage(null);
  }

  function apply() {
    if (!valid) return;
    const next = clone(current);
    if (op === "swap") {
      [next[target], next[source]] = [next[source], next[target]];
      push(`R${target + 1} ↔ R${source + 1}`, next);
      return;
    }
    if (!k) return;
    if (op === "scale") {
      if (k.n === 0) {
        setMessage("Scaling a row by zero destroys the equation. Use a nonzero number.");
        return;
      }
      next[target] = next[target].map((x) => mul(x, k));
      push(`R${target + 1} ← ${fmt(k)}·R${target + 1}`, next);
      return;
    }
    next[target] = next[target].map((x, j) => sub(x, mul(k, next[source][j])));
    const sign = k.n < 0 ? `+ ${fmt({ n: -k.n, d: k.d })}` : `− ${fmt(k)}`;
    push(`R${target + 1} ← R${target + 1} ${sign}·R${source + 1}`, next);
  }

  function applyNext() {
    if (!hint) return;
    push(describe(hint), applyHint(current, hint));
  }

  function undo() {
    if (!history.length) return;
    const previous = history[history.length - 1];
    setCurrent(previous.matrix);
    setHistory((h) => h.slice(0, -1));
    setMessage(null);
  }

  const selectClass =
    "rounded-md border border-card-border bg-card px-2 py-1.5 text-sm text-heading outline-none focus:border-accent";

  return (
    <section className="not-prose my-6 overflow-hidden rounded-[var(--radius-lg)] border border-card-border bg-muted/60">
      <div className="border-b border-card-border bg-card px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-secondary">Interactive lab</p>
        <h3 className="text-base font-semibold text-heading">{title}</h3>
      </div>

      <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <MatrixView rows={fmtMat(current)} highlightRows={[target]} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-secondary">
            <span className="rounded-full bg-muted px-2.5 py-1">{n} rows</span>
            <span className="rounded-full bg-muted px-2.5 py-1">{current[0]?.length ?? 0} columns (augmented)</span>
            <span className={`rounded-full px-2.5 py-1 ${echelon ? "bg-success-bg text-success" : "bg-accent-bg text-accent"}`}>
              {echelon ? "Row-echelon form" : `${history.length} operation${history.length === 1 ? "" : "s"} applied`}
            </span>
          </div>

          <div
            className={`rounded-[var(--radius-md)] border px-3 py-2 text-sm ${
              echelon ? "border-success bg-success/10 text-heading" : "border-card-border bg-card text-body"
            }`}
            role="status"
          >
            {echelon ? (
              solved ? (
                <p>
                  <span className="font-semibold text-success">Solved.</span> Back-substitution gives {solutionText(solved)}.
                </p>
              ) : (
                <p>
                  The matrix is in echelon form. It does not have one unique solution — check the last column and the pivot
                  columns.
                </p>
              )
            ) : (
              <p>
                <span className="font-semibold text-heading">Next idea:</span> put the leftmost available pivot in place, then
                clear the entries below it. Use the controls, or press <em>Show next step</em> if you are stuck.
              </p>
            )}
          </div>

          {message && (
            <p className="rounded-[var(--radius-sm)] border border-error bg-error/10 px-3 py-2 text-sm text-error" role="alert">
              {message}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={applyNext}
              disabled={!hint}
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              Show next step
            </button>
            <button
              type="button"
              onClick={undo}
              disabled={!history.length}
              className="rounded-full border border-card-border bg-card px-4 py-2 text-sm font-medium text-heading disabled:opacity-40"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrent(clone(start));
                setHistory([]);
                setMessage(null);
              }}
              className="rounded-full border border-card-border bg-card px-4 py-2 text-sm font-medium text-heading"
            >
              Reset matrix
            </button>
          </div>

          <details className="rounded-[var(--radius-sm)] border border-card-border bg-card px-3 py-2 text-sm">
            <summary className="cursor-pointer font-medium text-heading">Operation history</summary>
            {history.length === 0 ? (
              <p className="mt-2 text-secondary">No operations yet.</p>
            ) : (
              <ol className="mt-2 list-decimal space-y-1 pl-5 font-mono text-xs text-body">
                {history.map((h, i) => (
                  <li key={i}>{h.label}</li>
                ))}
              </ol>
            )}
          </details>
        </div>

        <div className="space-y-3 rounded-[var(--radius-md)] border border-card-border bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">Apply an operation</p>
          <label className="block text-sm text-body">
            Operation
            <select value={op} onChange={(e) => setOp(e.target.value as Op)} className={`${selectClass} mt-1 w-full`}>
              <option value="clear">Row target ← row target − k · source</option>
              <option value="scale">Row target ← k · row target</option>
              <option value="swap">Swap two rows</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm text-body">
              Target row
              <select value={target} onChange={(e) => setTarget(Number(e.target.value))} className={`${selectClass} mt-1 w-full`}>
                {current.map((_, i) => (
                  <option key={i} value={i}>
                    R{i + 1}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-body">
              Source row
              <select value={source} onChange={(e) => setSource(Number(e.target.value))} className={`${selectClass} mt-1 w-full`}>
                {current.map((_, i) => (
                  <option key={i} value={i}>
                    R{i + 1}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {op !== "swap" && (
            <label className="block text-sm text-body">
              Multiplier k
              <input
                value={factor}
                onChange={(e) => setFactor(e.target.value)}
                spellCheck={false}
                inputMode="text"
                aria-label="Multiplier k"
                className={`${selectClass} mt-1 w-full font-mono ${factor.trim() && !parseRat(factor) ? "border-error text-error" : ""}`}
              />
              <span className="mt-1 block text-xs text-secondary">Fractions such as 3/4 and decimals are accepted.</span>
            </label>
          )}

          <button
            type="button"
            onClick={apply}
            disabled={!valid}
            className="w-full rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            Apply operation
          </button>

          <div className="rounded-[var(--radius-sm)] bg-muted px-3 py-2 text-xs leading-relaxed text-body">
            <p className="font-semibold text-heading">Remember</p>
            <p className="mt-1">The three elementary operations do not change the solution set.</p>
          </div>
        </div>
      </div>

      {note && <p className="border-t border-card-border px-4 py-3 text-xs leading-relaxed text-secondary">{note}</p>}
    </section>
  );
}
