"use client";

import { useMemo, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { fmt, run, type Database, type Result } from "@/lib/database/miniSql";
import { missionStart, type SqlCtx, type SqlLogEntry, type SqlMission } from "@/lib/database/practiceRoom";

/**
 * One SQL mission: an editor that runs against the in-browser engine, a task list that ticks
 * itself from the database and the results, the tables as they are now, and "Run as" for
 * permission tasks. Ticked tasks stay ticked.
 */
export default function SqlLab({ mission, remembered, onProgress }: { mission: SqlMission; remembered?: boolean[]; onProgress?: (done: boolean[]) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const start = useMemo(() => missionStart(mission), [mission]);
  const [db, setDb] = useState<Database>(start);
  const [log, setLog] = useState<SqlLogEntry[]>([]);
  const [last, setLast] = useState<SqlLogEntry[]>([]);
  const [sql, setSql] = useState(mission.starter);
  const [user, setUser] = useState("dbo");
  const [ever, setEver] = useState<boolean[]>(() => remembered ?? []);
  const [hints, setHints] = useState<Record<number, boolean>>({});
  const { contextSafe } = useGSAP({ scope: root });

  const flash = contextSafe(() => {
    if (prefersReducedMotion()) return;
    gsap.fromTo(".sl-result", { opacity: 0.2, y: 6 }, { opacity: 1, y: 0, stagger: 0.05, duration: 0.25 });
  });

  const execute = () => {
    if (!sql.trim()) return;
    const r = run(db, sql, user);
    const entries = r.results.map((result: Result) => ({ sql: result.statement, user, result }));
    const ctx: SqlCtx = { db: r.db, log: [...log, ...entries] };
    setDb(r.db);
    setLog(ctx.log);
    setLast(entries);
    const next = mission.tasks.map((t, i) => !!ever[i] || t.check(ctx));
    if (next.some((v, i) => v !== !!ever[i])) {
      setEver(next);
      onProgress?.(next);
    }
    requestAnimationFrame(flash);
  };

  const reset = () => {
    setDb(start);
    setLog([]);
    setLast([]);
    setSql(mission.starter);
    setUser("dbo");
  };

  const done = mission.tasks.filter((_, i) => ever[i]).length;
  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors";
  const tables = Object.values(db.tables);

  return (
    <div ref={root} className="space-y-3">
      <div className="rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold text-heading">Tasks</p>
          <span className={`font-mono text-xs ${done === mission.tasks.length ? "font-semibold text-success" : "text-secondary"}`}>
            {done}/{mission.tasks.length} done
          </span>
        </div>
        <ol className="space-y-1.5">
          {mission.tasks.map((t, i) => (
            <li key={i} className="flex gap-2 text-sm">
              <span aria-hidden className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${ever[i] ? "bg-success text-white" : "border border-card-border text-secondary"}`}>
                {ever[i] ? "✓" : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className={ever[i] ? "text-secondary line-through" : "text-body"}>{t.text}</span>
                <span className="sr-only">{ever[i] ? " (done)" : " (not done yet)"}</span>
                {!ever[i] && (
                  <button type="button" className="ml-2 text-xs font-medium text-accent hover:underline" onClick={() => setHints({ ...hints, [i]: !hints[i] })}>
                    {hints[i] ? "hide hint" : "hint"}
                  </button>
                )}
                {hints[i] && !ever[i] && <code className="mt-1 block rounded bg-muted px-2 py-1 font-mono text-xs text-heading">{t.hint}</code>}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-2">
        <label htmlFor={`sql-${mission.id}`} className="sr-only">
          SQL to run
        </label>
        <textarea
          id={`sql-${mission.id}`}
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              execute();
            }
          }}
          rows={8}
          spellCheck={false}
          className="w-full rounded-[var(--radius-sm)] border border-card-border bg-[#16171f] p-3 font-mono text-sm leading-relaxed text-[#e4e6ee] outline-none focus:border-accent"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={execute} className={`${btn} border-accent bg-accent text-white hover:opacity-90`}>
            ▶ Run (Ctrl+Enter)
          </button>
          {mission.users && (
            <label className="flex items-center gap-1.5 text-sm text-body">
              Run as
              <select value={user} onChange={(e) => setUser(e.target.value)} className="rounded border border-card-border bg-card px-2 py-1 text-sm text-heading">
                {mission.users.map((u) => (
                  <option key={u} value={u}>
                    {u}
                    {u === "dbo" ? " (owner)" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" onClick={reset} className={`${btn} ml-auto border-card-border bg-card text-secondary hover:border-accent`}>
            ↻ Reset the database
          </button>
        </div>
      </div>

      {last.length > 0 && (
        <div className="space-y-1.5" aria-live="polite">
          {last.map((l, i) => (
            <div
              key={i}
              className={`sl-result rounded-[var(--radius-sm)] border px-3 py-2 text-sm ${
                l.result.kind === "error" ? "border-error bg-error-bg text-error" : "border-card-border bg-card text-body"
              }`}
            >
              <code className="block truncate font-mono text-xs text-secondary">
                {l.user !== "dbo" ? `[${l.user}] ` : ""}
                {l.sql}
              </code>
              {l.result.kind === "rows" ? (
                <div className="mt-1 overflow-x-auto">
                  <table className="w-full border-collapse text-left font-mono text-xs">
                    <thead>
                      <tr>
                        {l.result.columns.map((c) => (
                          <th key={c} className="border border-card-border bg-muted px-2 py-1 text-heading">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {l.result.rows.map((r, k) => (
                        <tr key={k}>
                          {(l.result as Extract<Result, { kind: "rows" }>).columns.map((c) => (
                            <td key={c} className="border border-card-border px-2 py-1 text-body">
                              {fmt(r[c])}
                            </td>
                          ))}
                        </tr>
                      ))}
                      {!l.result.rows.length && (
                        <tr>
                          <td colSpan={l.result.columns.length} className="px-2 py-1 text-secondary">
                            (no rows)
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-0.5">{l.result.message}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Tables now</p>
        {tables.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {tables.map((tb) => (
              <div key={tb.name} className="rounded-[var(--radius-sm)] border border-card-border bg-card p-2 text-xs">
                <p className="font-mono font-bold text-heading">
                  {tb.name} <span className="font-sans font-normal text-secondary">· {tb.rows.length} row{tb.rows.length === 1 ? "" : "s"}</span>
                </p>
                <p className="mt-1 flex flex-wrap gap-1 font-mono">
                  {tb.columns.map((c) => (
                    <span key={c.name} className={`rounded border border-card-border px-1 ${tb.pk.includes(c.name) ? "font-semibold text-heading underline" : "text-body"}`} title={`${c.type.text}${c.notNull ? " NOT NULL" : ""}`}>
                      {c.name}
                    </span>
                  ))}
                </p>
                {tb.fks.map((f) => (
                  <p key={f.cols.join()} className="mt-1 text-secondary">
                    FK {f.cols.join(", ")} → {f.refTable}({f.refCols.join(", ")}) ON DELETE {f.onDelete}
                  </p>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-secondary">No tables yet.</p>
        )}
      </div>
    </div>
  );
}
