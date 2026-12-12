"use client";

import { useMemo, useState } from "react";
import { leastSquaresLine } from "@/lib/linearAlgebra/numeric";
import { fmtNum, parseRat } from "@/lib/linearAlgebra/rational";

type PointText = { x: string; y: string };

const PRESETS: { id: string; label: string; points: PointText[] }[] = [
  {
    id: "group9",
    label: "Group 9: (−2,1) … (2,4)",
    points: [
      { x: "-2", y: "1" },
      { x: "-1", y: "1" },
      { x: "0", y: "2" },
      { x: "1", y: "3" },
      { x: "2", y: "4" },
    ],
  },
  {
    id: "lecture",
    label: "Lecture exercise: (1,2) … (5,6)",
    points: [
      { x: "1", y: "2" },
      { x: "2", y: "3" },
      { x: "3", y: "5" },
      { x: "4", y: "4" },
      { x: "5", y: "6" },
    ],
  },
  {
    id: "perfect",
    label: "Perfect line y = 2x + 1",
    points: [
      { x: "0", y: "1" },
      { x: "1", y: "3" },
      { x: "2", y: "5" },
      { x: "3", y: "7" },
    ],
  },
];

function toNumber(s: string): number | null {
  const r = parseRat(s);
  return r ? r.n / r.d : null;
}

export default function LeastSquaresLab() {
  const [points, setPoints] = useState<PointText[]>(PRESETS[0].points);
  const [preset, setPreset] = useState("group9");

  const parsed = points.map((p) => ({ x: toNumber(p.x), y: toNumber(p.y) }));
  const valid = parsed.length >= 2 && parsed.every((p) => p.x !== null && p.y !== null);
  const fit = useMemo(() => {
    if (!valid) return null;
    return leastSquaresLine(parsed.map((p) => [p.x!, p.y!] as [number, number]));
  }, [valid, parsed]);

  function update(i: number, key: "x" | "y", value: string) {
    setPoints((old) => old.map((p, j) => (j === i ? { ...p, [key]: value } : p)));
    setPreset("custom");
  }

  function loadPreset(id: string) {
    const found = PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPreset(id);
    setPoints(found.points.map((p) => ({ ...p })));
  }

  const xs = parsed.map((p) => p.x ?? 0);
  const ys = parsed.map((p) => p.y ?? 0);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const xPad = Math.max(1, (maxX - minX) * 0.15);
  const yPad = Math.max(1, (maxY - minY) * 0.2);
  const x0 = minX - xPad;
  const x1 = maxX + xPad;
  const y0 = minY - yPad;
  const y1 = maxY + yPad;
  const W = 560;
  const H = 360;
  const sx = (x: number) => 48 + ((x - x0) / (x1 - x0 || 1)) * (W - 72);
  const sy = (y: number) => H - 40 - ((y - y0) / (y1 - y0 || 1)) * (H - 68);

  return (
    <section className="not-prose my-6 overflow-hidden rounded-[var(--radius-lg)] border border-card-border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b border-card-border px-4 py-3">
        <div className="mr-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">Least-squares lab</p>
          <h3 className="text-base font-semibold text-heading">Fit y = ax + b to your own data</h3>
        </div>
        <select
          value={preset}
          onChange={(e) => loadPreset(e.target.value)}
          aria-label="Load a data preset"
          className="rounded-md border border-card-border bg-card px-2 py-1 text-xs text-body"
        >
          {preset === "custom" && <option value="custom">Custom data</option>}
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-3">
          <div className="rounded-[var(--radius-md)] border border-card-border bg-muted/50 p-1">
            {valid && fit ? (
              <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Data points, best-fit line and residuals">
                <line x1="48" y1={sy(0)} x2={W - 24} y2={sy(0)} stroke="var(--secondary)" strokeWidth="1" />
                <line x1={sx(0)} y1="24" x2={sx(0)} y2={H - 30} stroke="var(--secondary)" strokeWidth="1" />
                {parsed.map((p, i) => (
                  <line
                    key={`r-${i}`}
                    x1={sx(p.x!)}
                    y1={sy(p.y!)}
                    x2={sx(p.x!)}
                    y2={sy(fit.predicted[i])}
                    stroke="var(--accent-warm)"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    opacity="0.8"
                  />
                ))}
                <line
                  x1={sx(x0)}
                  y1={sy(fit.slope * x0 + fit.intercept)}
                  x2={sx(x1)}
                  y2={sy(fit.slope * x1 + fit.intercept)}
                  stroke="var(--accent)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {parsed.map((p, i) => (
                  <g key={i}>
                    <circle cx={sx(p.x!)} cy={sy(p.y!)} r="5.5" fill="var(--accent-warm)" stroke="var(--card)" strokeWidth="1.5" />
                    <text x={sx(p.x!) + 8} y={sy(p.y!) - 8} fontSize="10" fill="var(--secondary)" fontFamily="monospace">
                      ({fmtNum(p.x!, 2)}, {fmtNum(p.y!, 2)})
                    </text>
                  </g>
                ))}
                <text x={W - 26} y={sy(0) - 8} textAnchor="end" fontSize="10" fill="var(--secondary)">
                  x
                </text>
                <text x={sx(0) + 8} y="30" fontSize="10" fill="var(--secondary)">
                  y
                </text>
                <text x="56" y="38" fontSize="11" fill="var(--accent)" fontFamily="monospace">
                  y = {fmtNum(fit.slope)}x + {fmtNum(fit.intercept)}
                </text>
              </svg>
            ) : (
              <p className="p-6 text-sm text-error">Use at least two points with numeric x and y values.</p>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-sm">
              <thead>
                <tr className="border-b border-card-border text-left text-xs uppercase tracking-wide text-secondary">
                  <th className="py-1 pr-2 font-semibold">Point</th>
                  <th className="py-1 pr-2 font-semibold">x</th>
                  <th className="py-1 pr-2 font-semibold">y</th>
                  <th className="py-1 pr-2 font-semibold">ŷ</th>
                  <th className="py-1 pr-2 font-semibold">residual</th>
                  <th className="py-1" />
                </tr>
              </thead>
              <tbody>
                {points.map((p, i) => (
                  <tr key={i} className="border-b border-card-border/60">
                    <td className="py-1.5 pr-2 text-secondary">{i + 1}</td>
                    <td className="py-1.5 pr-2">
                      <input
                        value={p.x}
                        onChange={(e) => update(i, "x", e.target.value)}
                        aria-label={`x of point ${i + 1}`}
                        className="w-16 rounded border border-card-border bg-card px-1 py-0.5 text-center font-mono text-sm"
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        value={p.y}
                        onChange={(e) => update(i, "y", e.target.value)}
                        aria-label={`y of point ${i + 1}`}
                        className="w-16 rounded border border-card-border bg-card px-1 py-0.5 text-center font-mono text-sm"
                      />
                    </td>
                    <td className="py-1.5 pr-2 font-mono text-body">{fit ? fmtNum(fit.predicted[i]) : "—"}</td>
                    <td className="py-1.5 pr-2 font-mono text-body">{fit ? fmtNum(fit.residuals[i]) : "—"}</td>
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setPoints((old) => old.filter((_, j) => j !== i));
                          setPreset("custom");
                        }}
                        disabled={points.length <= 2}
                        className="text-xs text-error disabled:opacity-30"
                        aria-label={`Remove point ${i + 1}`}
                      >
                        remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => {
              setPoints((old) => [...old, { x: String(old.length), y: "0" }]);
              setPreset("custom");
            }}
            className="rounded-full border border-card-border px-3 py-1 text-xs font-medium text-body hover:border-accent"
          >
            + Add point
          </button>
        </div>

        <div className="space-y-3">
          {fit ? (
            <>
              <dl className="space-y-2 rounded-[var(--radius-md)] border border-card-border bg-muted/50 p-3 text-sm">
                <Row label="slope a" value={fmtNum(fit.slope)} />
                <Row label="intercept b" value={fmtNum(fit.intercept)} />
                <Row label="SSE" value={fmtNum(fit.sse)} />
                <Row label="SST" value={fmtNum(fit.sst)} />
                <Row label="R²" value={fmtNum(fit.r2)} />
              </dl>
              <div className="rounded-[var(--radius-md)] border border-card-border bg-card p-3 text-sm text-body">
                <p className="font-semibold text-heading">How to read it</p>
                <p className="mt-1 text-xs leading-relaxed">
                  SSE is the sum of squared vertical residuals. R² = 1 − SSE/SST is the fraction of the variation in y explained by
                  the line. An R² near 1 means the line follows the data closely; the residuals show where it misses.
                </p>
              </div>
              <p className="text-xs text-secondary">
                The fit is computed by the same QR route as the lesson: solve R p = Qᵀy for p = (a, b)ᵀ.
              </p>
            </>
          ) : (
            <p className="text-sm text-secondary">Enter data to see the fit.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-secondary">{label}</dt>
      <dd className="font-mono text-heading">{value}</dd>
    </div>
  );
}
