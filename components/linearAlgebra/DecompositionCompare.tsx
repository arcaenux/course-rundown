"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import MatrixView from "./MatrixView";
import { fmtMat, matNumbers, matParse } from "@/lib/linearAlgebra/matrix";
import { det, rank } from "@/lib/linearAlgebra/matrix";
import { luCrout, luDoolittle, plu } from "@/lib/linearAlgebra/decomposition";
import { cholesky, qr, svd } from "@/lib/linearAlgebra/numeric";
import { fmt, parseRat } from "@/lib/linearAlgebra/rational";

function numRows(rows: number[][]): string[][] {
  return rows.map((row) =>
    row.map((x) => {
      if (Math.abs(x) < 1e-10) return "0";
      return x.toFixed(3).replace(/\.?0+$/, "");
    })
  );
}

type Card = {
  key: string;
  title: string;
  badge: string;
  matrices: { label: string; rows: string[][] }[];
  lines: string[];
  error?: string;
};

function CardView({ card }: { card: Card }) {
  const reduced = useReducedMotion();
  return (
    <motion.article
      layout
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.3 }}
      className="rounded-[var(--radius-md)] border border-card-border bg-card p-4"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="font-semibold text-heading">{card.title}</h4>
        <span className="rounded-full bg-accent-bg px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">{card.badge}</span>
      </div>
      {card.error ? (
        <p className="mt-2 rounded-[var(--radius-sm)] border border-warning bg-warning-bg px-3 py-2 text-xs leading-relaxed text-body">
          {card.error}
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-start gap-4">
            {card.matrices.map((m) => (
              <MatrixView key={m.label} rows={m.rows} label={m.label} compact />
            ))}
          </div>
          <ul className="mt-3 space-y-1 text-xs leading-relaxed text-body">
            {card.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      )}
    </motion.article>
  );
}

function InputCell({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const bad = value.trim() !== "" && !parseRat(value);
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      spellCheck={false}
      inputMode="text"
      className={`w-[4.2rem] rounded-md border bg-card px-1 py-1 text-center font-mono text-sm text-heading outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20 ${
        bad ? "border-error text-error" : "border-card-border"
      }`}
    />
  );
}

export default function DecompositionCompare({
  initial,
  title = "Compare the factorisations",
  note,
}: {
  initial: string[][];
  title?: string;
  note?: string;
}) {
  const n0 = initial.length;
  const [n, setN] = useState(n0);
  const [rows, setRows] = useState<string[][]>(initial.map((r) => [...r]));
  const [shown, setShown] = useState(false);

  const parsed = useMemo(() => matParse(rows), [rows]);

  function resize(next: number) {
    if (next < 2 || next > 5) return;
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
    setN(next);
    setShown(false);
  }

  const cards = useMemo<Card[]>(() => {
    if (!parsed) return [];
    const out: Card[] = [];
    const numeric = matNumbers(parsed);

    try {
      const { L, U } = luDoolittle(parsed);
      out.push({
        key: "doolittle",
        title: "Doolittle",
        badge: "A = LU",
        matrices: [
          { label: "L (unit lower)", rows: fmtMat(L) },
          { label: "U", rows: fmtMat(U) },
        ],
        lines: ["L has 1s on its diagonal.", "Multiply L and U to recover A exactly."],
      });
    } catch (error) {
      out.push({
        key: "doolittle",
        title: "Doolittle",
        badge: "A = LU",
        matrices: [],
        lines: [],
        error: error instanceof Error ? error.message : "This matrix has no LU factor without pivoting.",
      });
    }

    try {
      const { L, U } = luCrout(parsed);
      out.push({
        key: "crout",
        title: "Crout",
        badge: "A = LU",
        matrices: [
          { label: "L", rows: fmtMat(L) },
          { label: "U (unit upper)", rows: fmtMat(U) },
        ],
        lines: ["U has 1s on its diagonal.", "The same A, split the other way."],
      });
    } catch (error) {
      out.push({
        key: "crout",
        title: "Crout",
        badge: "A = LU",
        matrices: [],
        lines: [],
        error: error instanceof Error ? error.message : "This matrix has no Crout factor without pivoting.",
      });
    }

    try {
      const { P, L, U } = plu(parsed);
      out.push({
        key: "plu",
        title: "Partial pivoting",
        badge: "PA = LU",
        matrices: [
          { label: "P", rows: fmtMat(P) },
          { label: "L", rows: fmtMat(L) },
          { label: "U", rows: fmtMat(U) },
        ],
        lines: ["Rows are swapped so each pivot is the largest available in its column.", "P records the swaps: PA = LU."],
      });
    } catch (error) {
      out.push({
        key: "plu",
        title: "Partial pivoting",
        badge: "PA = LU",
        matrices: [],
        lines: [],
        error: error instanceof Error ? error.message : "No PLU factor could be formed.",
      });
    }

    try {
      const { R } = cholesky(numeric);
      out.push({
        key: "cholesky",
        title: "Cholesky",
        badge: "A = RᵀR",
        matrices: [{ label: "R", rows: numRows(R) }],
        lines: ["The matrix is symmetric positive definite.", "Every diagonal entry of R is positive."],
      });
    } catch (error) {
      out.push({
        key: "cholesky",
        title: "Cholesky",
        badge: "A = RᵀR",
        matrices: [],
        lines: [],
        error: error instanceof Error ? error.message : "This matrix is not symmetric positive definite.",
      });
    }

    try {
      const { Q, R } = qr(numeric);
      out.push({
        key: "qr",
        title: "QR",
        badge: "A = QR",
        matrices: [
          { label: "Q", rows: numRows(Q) },
          { label: "R", rows: numRows(R) },
        ],
        lines: ["Q has orthonormal columns.", "R is upper triangular; |det A| is the product of its diagonal."],
      });
    } catch (error) {
      out.push({
        key: "qr",
        title: "QR",
        badge: "A = QR",
        matrices: [],
        lines: [],
        error: error instanceof Error ? error.message : "A full QR factor does not exist.",
      });
    }

    try {
      const { S, rank: r } = svd(numeric);
      out.push({
        key: "svd",
        title: "SVD",
        badge: "A = UΣVᵀ",
        matrices: [
          {
            label: "Σ (diagonal)",
            rows: S.map((s, i) => S.map((_, j) => (i === j ? (Math.abs(s) < 1e-9 ? "0" : s.toFixed(3)) : "0"))),
          },
        ],
        lines: [`Singular values: ${S.map((s) => s.toFixed(3)).join(", ")}.`, `Rank = ${r}.`],
      });
    } catch {
      out.push({ key: "svd", title: "SVD", badge: "A = UΣVᵀ", matrices: [], lines: [], error: "No SVD could be computed." });
    }

    return out;
  }, [parsed]);

  return (
    <section className="not-prose my-6 overflow-hidden rounded-[var(--radius-lg)] border border-card-border bg-muted/60">
      <div className="flex flex-wrap items-center gap-3 border-b border-card-border bg-card px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">Interactive lab</p>
          <h3 className="text-base font-semibold text-heading">{title}</h3>
        </div>
        <div className="ml-auto flex items-center gap-1.5 text-xs">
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
            disabled={n >= 5}
            aria-label="Add a row and column"
            className="h-7 w-7 rounded-md border border-card-border bg-card font-semibold text-heading disabled:opacity-40"
          >
            +
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">Matrix A</p>
            <div className="space-y-1.5">
              {rows.map((row, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <span className="w-7 shrink-0 font-mono text-xs text-secondary">R{i + 1}</span>
                  {row.map((cell, j) => (
                    <InputCell
                      key={j}
                      value={cell}
                      label={`A row ${i + 1} column ${j + 1}`}
                      onChange={(v) => {
                        setRows((old) => old.map((r, ri) => (ri === i ? r.map((c, cj) => (cj === j ? v : c)) : r)));
                        setShown(false);
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2 pb-1">
            <button
              type="button"
              onClick={() => setShown(true)}
              disabled={!parsed}
              className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              {shown ? "Update comparison" : "Compare decompositions"}
            </button>
            <p className="text-xs text-secondary">
              {parsed
                ? `det A = ${fmt(det(parsed))} · rank = ${rank(parsed)}`
                : "Every entry must be an integer, fraction or decimal."}
            </p>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {shown && parsed && (
            <motion.div
              key="cards"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid gap-3 md:grid-cols-2"
            >
              {cards.map((card) => (
                <CardView key={card.key} card={card} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {note && <p className="text-xs leading-relaxed text-secondary">{note}</p>}
      </div>
    </section>
  );
}
