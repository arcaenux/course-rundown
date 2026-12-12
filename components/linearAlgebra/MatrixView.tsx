import type { Cell } from "@/lib/linearAlgebra/types";

/** A compact bracketed matrix or vector, with optional row/column highlights. */
export default function MatrixView({
  rows,
  label,
  highlightRows = [],
  highlightCols = [],
  compact = false,
}: {
  rows: Cell[][];
  label?: string;
  highlightRows?: number[];
  highlightCols?: number[];
  compact?: boolean;
}) {
  const cols = rows[0]?.length ?? 0;
  return (
    <figure className="not-prose inline-flex max-w-full flex-col items-center align-middle">
      {label && <figcaption className="mb-1 font-mono text-xs font-semibold text-secondary">{label}</figcaption>}
      <div className="inline-flex max-w-full items-stretch gap-1 overflow-x-auto py-0.5 text-heading">
        <span aria-hidden className="w-2 shrink-0 rounded-l-[4px] border-y-2 border-l-2 border-current" />
        <table className="border-collapse font-mono" style={{ fontSize: compact ? "0.78rem" : "0.9rem" }}>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td
                    key={j}
                    className={`whitespace-nowrap px-1.5 py-0.5 text-center tabular-nums transition-colors ${
                      highlightRows.includes(i) && (highlightCols.length === 0 || highlightCols.includes(j))
                        ? "rounded bg-accent-bg font-semibold text-accent"
                        : ""
                    }`}
                  >
                    {cell === "" || cell === undefined ? "\u00a0" : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
            {cols === 0 && (
              <tr>
                <td className="px-2 py-1 text-secondary">empty</td>
              </tr>
            )}
          </tbody>
        </table>
        <span aria-hidden className="w-2 shrink-0 rounded-r-[4px] border-y-2 border-r-2 border-current" />
      </div>
    </figure>
  );
}
