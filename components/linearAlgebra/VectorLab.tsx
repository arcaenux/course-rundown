"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import {
  add,
  angleDeg,
  dot,
  fmtVec,
  norm,
  normalize,
  orthogonal,
  scalarProjection,
  scale,
  vectorProjection,
} from "@/lib/linearAlgebra/vectors";
import { fmtNum, parseRat } from "@/lib/linearAlgebra/rational";

const DEFAULT_U = ["2", "3"];
const DEFAULT_V = ["4", "-1"];

function parseVec(values: string[]): number[] | null {
  const out: number[] = [];
  for (const value of values) {
    const r = parseRat(value);
    if (!r) return null;
    out.push(r.n / r.d);
  }
  return out;
}

export default function VectorLab() {
  const [uText, setUText] = useState(DEFAULT_U);
  const [vText, setVText] = useState(DEFAULT_V);
  const [kText, setKText] = useState("2");
  const [showProjection, setShowProjection] = useState(true);
  const marker = useId().replace(/:/g, "");

  const u = parseVec(uText);
  const v = parseVec(vText);
  const k = parseRat(kText);
  const valid = !!u && !!v && !!k;

  const stats = useMemo(() => {
    if (!valid) return null;
    const ku = scale(k!.n / k!.d, u!);
    const sum = add(u!, v!);
    const proj = vectorProjection(v!, u!);
    return {
      sum,
      ku,
      normU: norm(u!),
      normV: norm(v!),
      unitU: norm(u!) ? normalize(u!) : null,
      dot: dot(u!, v!),
      angle: angleDeg(u!, v!),
      scalarProj: scalarProjection(v!, u!),
      proj,
      orthogonal: orthogonal(u!, v!),
    };
  }, [u, v, k, valid]);

  const points = [u, v, stats?.sum, stats?.ku, stats?.proj].filter(Boolean) as number[][];
  const extent = Math.max(4, ...points.flat().map((x) => Math.abs(x))) + 1.5;

  function field(values: string[], set: (v: string[]) => void, prefix: string, labels: string[]) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm font-semibold text-heading">{prefix}</span>
        <span className="text-secondary">=</span>
        {labels.map((label, i) => (
          <div key={label} className="flex items-center gap-1">
            <span className="font-mono text-xs text-secondary">{label}</span>
            <input
              value={values[i]}
              onChange={(e) => set(values.map((x, j) => (j === i ? e.target.value : x)))}
              aria-label={`${prefix} ${label}`}
              className={`w-16 rounded-md border bg-card px-1.5 py-1 text-center font-mono text-sm text-heading outline-none focus:border-accent ${
                parseRat(values[i]) ? "border-card-border" : "border-error"
              }`}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <section className="not-prose my-6 overflow-hidden rounded-[var(--radius-lg)] border border-card-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-card-border px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">Vector lab</p>
          <h3 className="text-base font-semibold text-heading">Change the vectors and watch the geometry</h3>
        </div>
        <button
          type="button"
          onClick={() => setShowProjection((s) => !s)}
          aria-pressed={showProjection}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
            showProjection ? "border-accent bg-accent text-accent-contrast" : "border-card-border text-body"
          }`}
        >
          {showProjection ? "Projection on" : "Projection off"}
        </button>
      </div>

      <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-4">
            {field(uText, setUText, "u", ["x", "y"])}
            {field(vText, setVText, "v", ["x", "y"])}
            <div className="flex items-center gap-1">
              <span className="font-mono text-sm font-semibold text-heading">k</span>
              <span className="text-secondary">=</span>
              <input
                value={kText}
                onChange={(e) => setKText(e.target.value)}
                aria-label="scalar k"
                className="w-16 rounded-md border border-card-border bg-card px-1.5 py-1 text-center font-mono text-sm text-heading outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] border border-card-border bg-muted/60 p-1">
            <svg viewBox={`${-extent} ${-extent} ${2 * extent} ${2 * extent}`} className="h-auto w-full" role="img" aria-label="Vectors u, v, their sum and projection on a coordinate plane">
              <defs>
                <marker id={`arrow-u-${marker}`} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="var(--accent)" />
                </marker>
                <marker id={`arrow-v-${marker}`} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="var(--accent-warm)" />
                </marker>
                <marker id={`arrow-s-${marker}`} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="var(--success)" />
                </marker>
              </defs>
              {Array.from({ length: Math.ceil(extent) * 2 + 1 }, (_, i) => i - Math.ceil(extent)).map((tick) => (
                <g key={tick}>
                  <line x1={tick} y1={-extent} x2={tick} y2={extent} stroke="var(--card-border)" strokeWidth="0.04" />
                  <line x1={-extent} y1={tick} x2={extent} y2={tick} stroke="var(--card-border)" strokeWidth="0.04" />
                </g>
              ))}
              <line x1={-extent} y1="0" x2={extent} y2="0" stroke="var(--secondary)" strokeWidth="0.07" />
              <line x1="0" y1={-extent} x2="0" y2={extent} stroke="var(--secondary)" strokeWidth="0.07" />

              {u && (
                <line x1="0" y1="0" x2={u[0]} y2={-u[1]} stroke="var(--accent)" strokeWidth="0.11" markerEnd={`url(#arrow-u-${marker})`}>
                  <title>{`u = ${fmtVec(u)}`}</title>
                </line>
              )}
              {v && (
                <line x1="0" y1="0" x2={v[0]} y2={-v[1]} stroke="var(--accent-warm)" strokeWidth="0.11" markerEnd={`url(#arrow-v-${marker})`}>
                  <title>{`v = ${fmtVec(v)}`}</title>
                </line>
              )}
              {stats && (
                <line
                  x1="0"
                  y1="0"
                  x2={stats.sum[0]}
                  y2={-stats.sum[1]}
                  stroke="var(--success)"
                  strokeWidth="0.07"
                  strokeDasharray="0.35 0.25"
                  markerEnd={`url(#arrow-s-${marker})`}
                >
                  <title>{`u + v = ${fmtVec(stats.sum)}`}</title>
                </line>
              )}
              {showProjection && stats && (
                <>
                  <line
                    x1="0"
                    y1="0"
                    x2={stats.proj[0]}
                    y2={-stats.proj[1]}
                    stroke="var(--highlight)"
                    strokeWidth="0.2"
                    opacity="0.8"
                  >
                    <title>{`projection = ${fmtVec(stats.proj)}`}</title>
                  </line>
                  <line
                    x1={v![0]}
                    y1={-v![1]}
                    x2={stats.proj[0]}
                    y2={-stats.proj[1]}
                    stroke="var(--secondary)"
                    strokeWidth="0.04"
                    strokeDasharray="0.2 0.18"
                  />
                </>
              )}
            </svg>
          </div>
          <p className="text-xs text-secondary">
            Blue: <strong className="text-heading">u</strong>. Orange: <strong className="text-heading">v</strong>. Green dashes:{" "}
            <strong className="text-heading">u + v</strong>. Yellow: the projection of v onto u.
          </p>
        </div>

        <div className="space-y-3 text-sm">
          {!valid || !stats ? (
            <p className="rounded-[var(--radius-md)] border border-error bg-error/10 p-3 text-error">
              Enter numbers (integers, fractions or decimals) for u, v and k.
            </p>
          ) : (
            <>
              <dl className="space-y-1.5 rounded-[var(--radius-md)] border border-card-border bg-muted/50 p-3">
                <Row label="u + v" value={fmtVec(stats.sum)} />
                <Row label="k u" value={fmtVec(stats.ku)} />
                <Row label="‖u‖" value={fmtNum(stats.normU)} />
                <Row label="‖v‖" value={fmtNum(stats.normV)} />
                <Row label="u · v" value={fmtNum(stats.dot)} />
                <Row label="angle" value={`${fmtNum(stats.angle)}°`} />
                <Row label="unit u" value={stats.unitU ? fmtVec(stats.unitU) : "—"} />
                <Row label={<>comp<sub>u</sub> v</>} value={fmtNum(stats.scalarProj)} />
                <Row label={<>proj<sub>u</sub> v</>} value={fmtVec(stats.proj)} />
              </dl>
              <p
                className={`rounded-[var(--radius-md)] border p-3 text-xs leading-relaxed ${
                  stats.orthogonal ? "border-success bg-success/10 text-body" : "border-card-border bg-card text-body"
                }`}
              >
                {stats.orthogonal
                  ? "u · v = 0, so the vectors are orthogonal (perpendicular)."
                  : `The vectors are not orthogonal: u · v = ${fmtNum(stats.dot)} ≠ 0.`}
              </p>
            </>
          )}
          <p className="text-xs text-secondary">
            Try the lecture pair u = (2, 3), v = (4, −1). Set k = −1 to see the opposite direction; set v = (1, 0) to project onto
            the x-axis.
          </p>
        </div>
      </div>
    </section>
  );
}

function Row({ label, value }: { label: ReactNode; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-secondary">{label}</dt>
      <dd className="font-mono text-heading">{value}</dd>
    </div>
  );
}
