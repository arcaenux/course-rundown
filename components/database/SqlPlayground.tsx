"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { OWNER, PRIVILEGES, allowed, emptyDatabase, fmt, run, type Database, type Result } from "@/lib/database/miniSql";

const EXAMPLES: { label: string; sql: string }[] = [
  {
    label: "1 · CREATE the tables",
    sql: `-- DDL: define the structure first.
CREATE TABLE DEPARTMENT (
  Dnumber   INT          NOT NULL,
  Dname     VARCHAR(15)  NOT NULL UNIQUE,
  PRIMARY KEY (Dnumber)
);

CREATE TABLE EMPLOYEE (
  Ssn       CHAR(9)       NOT NULL,
  Fname     VARCHAR(15)   NOT NULL,
  Lname     VARCHAR(15)   NOT NULL,
  Bdate     DATE,
  Salary    DECIMAL(10,2),
  Dno       INT           DEFAULT 1,
  PRIMARY KEY (Ssn),
  FOREIGN KEY (Dno) REFERENCES DEPARTMENT(Dnumber) ON DELETE SET NULL
);`,
  },
  {
    label: "2 · INSERT and SELECT",
    sql: `INSERT INTO DEPARTMENT VALUES (1, 'Headquarters'), (5, 'Research');
INSERT INTO EMPLOYEE VALUES ('123456789', 'John', 'Smith', '1965-01-09', 30000, 5);
INSERT INTO EMPLOYEE VALUES ('333445555', 'Franklin', 'Wong', '1955-12-08', 40000, 5);
SELECT Fname, Lname, Salary FROM EMPLOYEE WHERE Salary > 35000;`,
  },
  {
    label: "3 · Break the constraints",
    sql: `-- Each line breaks a different rule. Read the error for each one.
INSERT INTO EMPLOYEE VALUES ('123456789', 'Ama', 'Mensah', '1990-03-01', 28000, 1);
INSERT INTO EMPLOYEE VALUES (NULL, 'Kofi', 'Boateng', '1992-07-14', 31000, 1);
INSERT INTO EMPLOYEE VALUES ('987987987', 'Esi', 'Owusu', '1988-11-30', 26000, 7);
INSERT INTO EMPLOYEE VALUES ('666884444', 'Yaw', 'Asante', '30/01/1990', 26000, 1);
INSERT INTO DEPARTMENT VALUES (4, 'Research');`,
  },
  {
    label: "4 · ALTER and DROP",
    sql: `ALTER TABLE EMPLOYEE ADD Email VARCHAR(40);
ALTER TABLE EMPLOYEE DROP COLUMN Bdate;
DROP TABLE DEPARTMENT;          -- refused: EMPLOYEE still references it
DELETE FROM DEPARTMENT WHERE Dnumber = 5;   -- ON DELETE SET NULL
SELECT * FROM EMPLOYEE;`,
  },
  {
    label: "5 · GRANT, REVOKE, DENY",
    sql: `-- DCL: run this as dbo, then switch "Run as" to kofi or ama and try SELECT * FROM EMPLOYEE;
GRANT SELECT ON EMPLOYEE TO PUBLIC;
GRANT INSERT, UPDATE ON EMPLOYEE TO ama;
DENY SELECT ON EMPLOYEE TO kofi;     -- beats the PUBLIC grant
-- REVOKE SELECT ON EMPLOYEE FROM kofi;  removes the DENY again`,
  },
];

const USERS = [OWNER, "ama", "kofi"];

/**
 * A browser-only SQL playground for CSM 297: type DDL, DML and DCL and watch
 * the catalog change. Tables appear as cards (keys underlined, foreign keys
 * named), new and changed tables flash, and a permission grid shows the effect
 * of GRANT / REVOKE / DENY. Run statements as different users to test them.
 */
export default function SqlPlayground({ start = 0 }: { start?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const [db, setDb] = useState<Database>(emptyDatabase);
  const [sql, setSql] = useState(EXAMPLES[start].sql);
  const [user, setUser] = useState(OWNER);
  const [results, setResults] = useState<Result[]>([]);
  const [changed, setChanged] = useState<string[]>([]);
  const [runs, setRuns] = useState(0);

  useGSAP(
    () => {
      if (!runs || prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.from(q(".sp-result"), { autoAlpha: 0, y: 8, duration: 0.35, stagger: 0.06, ease: "power2.out" });
      changed.forEach((t) => {
        const card = q(`[data-table="${t.toLowerCase()}"]`);
        gsap.fromTo(card, { boxShadow: "0 0 0 0 var(--accent)" }, { boxShadow: "0 0 0 4px var(--accent)", duration: 0.3, yoyo: true, repeat: 1 });
      });
      gsap.from(q(".sp-error"), { x: -6, duration: 0.07, repeat: 5, yoyo: true, clearProps: "x" });
    },
    { scope: root, dependencies: [runs] }
  );

  const exec = () => {
    const out = run(db, sql, user);
    setDb(out.db);
    setResults(out.results);
    setChanged([...new Set(out.results.flatMap((r) => (r.kind !== "error" && r.table ? [r.table] : [])))]);
    setRuns((r) => r + 1);
  };

  const tables = Object.values(db.tables);
  const btn = "min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors";

  return (
    <figure
      ref={root}
      className="not-prose my-6 space-y-3 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5"
      role="group"
      aria-label="SQL playground. Type SQL statements and run them against a small in-browser database."
    >
      <div className="space-y-1">
        <p className="text-sm font-semibold text-heading">SQL playground</p>
        <p className="text-sm text-secondary">
          Load an example or write your own SQL, then Run (Ctrl + Enter). Everything runs in your browser, and each statement either fully works or changes
          nothing.
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {EXAMPLES.map((e) => (
          <button key={e.label} type="button" onClick={() => setSql(e.sql)} className="min-h-8 rounded-full border border-card-border bg-card px-2.5 text-xs font-medium text-body hover:border-accent hover:text-accent">
            {e.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <label className="sr-only" htmlFor="sql-editor">
            SQL
          </label>
          <textarea
            id="sql-editor"
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                exec();
              }
            }}
            spellCheck={false}
            rows={14}
            className="block w-full resize-y rounded-[var(--radius-sm)] border border-card-border bg-code-bg p-3 font-mono text-[0.8rem] leading-relaxed text-code-text focus:border-accent focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={exec} className={`${btn} border-accent bg-accent text-white hover:opacity-90`}>
              ▶ Run
            </button>
            <label className="flex items-center gap-1.5 text-sm text-secondary">
              Run as
              <select value={user} onChange={(e) => setUser(e.target.value)} className="min-h-9 rounded-[var(--radius-sm)] border border-card-border bg-card px-2 font-mono text-sm text-heading">
                {USERS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                    {u === OWNER ? " (owner)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                setDb(emptyDatabase());
                setResults([]);
              }}
              className={`${btn} border-card-border bg-card text-heading hover:border-accent`}
            >
              ↻ Empty the database
            </button>
          </div>

          <div className="max-h-80 space-y-1.5 overflow-y-auto" aria-live="polite">
            {results.map((r, i) => (
              <div
                key={`${runs}-${i}`}
                className={`sp-result rounded-[var(--radius-sm)] border-l-4 bg-card px-3 py-2 text-sm ${r.kind === "error" ? "sp-error border-error" : "border-success"}`}
              >
                <p className="truncate font-mono text-xs text-secondary">{r.statement.replace(/--[^\n]*/g, "").replace(/\s+/g, " ").trim()}</p>
                {r.kind === "rows" ? (
                  <div className="mt-1 overflow-x-auto">
                    <p className="text-xs text-secondary">
                      {r.rows.length} row{r.rows.length === 1 ? "" : "s"}
                    </p>
                    {r.rows.length > 0 && (
                      <table className="mt-1 font-mono text-xs">
                        <thead>
                          <tr>
                            {r.columns.map((c) => (
                              <th key={c} className="border-b border-card-border px-2 py-1 text-left text-heading">
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {r.rows.map((row, k) => (
                            <tr key={k}>
                              {r.columns.map((c) => (
                                <td key={c} className={`px-2 py-0.5 ${row[c] === null ? "italic text-secondary" : "text-body"}`}>
                                  {row[c] === null ? "NULL" : String(row[c])}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                ) : (
                  <p className={r.kind === "error" ? "text-error" : "text-body"}>{r.message}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-secondary">Catalog ({tables.length} table{tables.length === 1 ? "" : "s"})</p>
          {tables.length === 0 && <p className="rounded-[var(--radius-sm)] border border-dashed border-card-border p-4 text-sm text-secondary">No tables yet. Run a CREATE TABLE.</p>}
          {tables.map((t) => (
            <div key={t.name} data-table={t.name.toLowerCase()} className="overflow-hidden rounded-[var(--radius-sm)] border border-card-border bg-card">
              <div className="flex items-center justify-between border-b border-card-border bg-accent-bg px-3 py-1.5">
                <span className="font-mono text-sm font-bold text-heading">{t.name}</span>
                <span className="text-xs text-secondary">
                  {t.rows.length} row{t.rows.length === 1 ? "" : "s"}
                </span>
              </div>
              <ul className="divide-y divide-card-border font-mono text-xs">
                {t.columns.map((c) => {
                  const fk = t.fks.find((f) => f.cols.includes(c.name));
                  return (
                    <li key={c.name} className="flex flex-wrap items-center gap-x-2 px-3 py-1">
                      <span className={`text-heading ${t.pk.includes(c.name) ? "font-bold underline" : ""}`}>{c.name}</span>
                      <span className="text-accent">{c.type.text}</span>
                      {c.notNull && <span className="text-secondary">NOT NULL</span>}
                      {t.pk.includes(c.name) && <span className="rounded bg-highlight-bg px-1 text-[0.65rem] font-bold text-heading">PK</span>}
                      {t.uniques.some((u) => u.includes(c.name)) && <span className="rounded bg-muted px-1 text-[0.65rem] text-secondary">UNIQUE</span>}
                      {c.default !== undefined && <span className="text-secondary">DEFAULT {fmt(c.default)}</span>}
                      {fk && (
                        <span className="rounded bg-info-bg px-1 text-[0.65rem] text-info">
                          FK → {fk.refTable}({fk.refCols.join(", ")}) {fk.onDelete !== "RESTRICT" ? `ON DELETE ${fk.onDelete}` : ""}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {(Object.keys(db.perms).length > 0 || user !== OWNER) && (
                <table className="w-full border-t border-card-border text-[0.68rem]">
                  <thead>
                    <tr className="text-secondary">
                      <th className="px-2 py-1 text-left font-medium">user</th>
                      {PRIVILEGES.map((p) => (
                        <th key={p} className="px-1 py-1 font-medium">
                          {p}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {["public", "ama", "kofi"].map((u) => (
                      <tr key={u} className="border-t border-card-border">
                        <td className="px-2 py-0.5 font-mono text-heading">{u === "public" ? "PUBLIC" : u}</td>
                        {PRIVILEGES.map((p) => {
                          const own = db.perms[u]?.[t.name.toLowerCase()]?.[p];
                          const can = u === "public" ? own === "GRANT" : allowed(db, u, t.name, p);
                          return (
                            <td key={p} className="px-1 py-0.5 text-center">
                              {own === "DENY" ? (
                                <span className="font-bold text-error" title="denied">
                                  ✗
                                </span>
                              ) : can ? (
                                <span className="font-bold text-success" title={own ? "granted" : "via PUBLIC"}>
                                  ✓{own ? "" : "ᴾ"}
                                </span>
                              ) : (
                                <span className="text-secondary">·</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
