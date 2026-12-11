"use client";

import { useEffect, useMemo, useState } from "react";
import ConstraintLab from "./ConstraintLab";
import ERBuilder from "./ERBuilder";
import ERChoiceQuiz from "./ERChoiceQuiz";
import ERDiagram from "./ERDiagram";
import SqlLab from "./SqlLab";
import { hospitalAssignment, manufacturingAssignment, type ERAssignment } from "@/lib/database/erAssignments";
import type { Verdict } from "@/lib/database/erBuilder";
import {
  DB_CONCEPTS,
  DB_DRILLS,
  DB_DRILL_TOPICS,
  DB_GROUPS,
  ER_BUILDS,
  ER_BUILD_MODELS,
  SQL_MISSIONS,
  buildConcepts,
  finishedPhases,
  isDbDrillCorrect,
  type DbDrill,
  type DbDrillTopic,
  type ErBuildId,
} from "@/lib/database/practiceRoom";

const STORAGE = "csm297-practice-room-v1";
const builderKey = (id: ErBuildId) => `csm297-er-build-${id}`;

type Progress = {
  drills: Record<string, boolean>;
  sql: Record<string, boolean[]>;
  /** Finished phases per ER build, and whether the whole build is right. */
  builds: Record<string, { phases: string[]; complete: boolean; correct: number; total: number }>;
};
const EMPTY: Progress = { drills: {}, sql: {}, builds: {} };

type Tab = "drills" | "sql" | "er" | "constraints" | "hospital" | "manufacturing" | "coverage";
const TABS: { id: Tab; label: string; extra?: boolean }[] = [
  { id: "drills", label: "Exam drills" },
  { id: "sql", label: "SQL missions" },
  { id: "er", label: "ER modelling" },
  { id: "constraints", label: "Constraint lab" },
  { id: "hospital", label: "Hospital assignment", extra: true },
  { id: "manufacturing", label: "Manufacturing assignment", extra: true },
  { id: "coverage", label: "Coverage map" },
];

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-sm transition-colors ${on ? "border-accent bg-accent text-accent-contrast" : "border-card-border text-body hover:border-accent"}`;
const btn = "rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

function Bar({ value, total, label }: { value: number; total: number; label: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm text-secondary">
        <span>{label}</span>
        <span>
          {value} / {total}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/**
 * The CSM 297 practice room: exam drills (with the 2026 midsem paper), SQL missions checked by the
 * in-browser engine, guided ER builds, the constraint lab, the Hospital and Manufacturing
 * assignments as extra modules (finished diagram, build it yourself, decisions quiz), and a
 * coverage map of every concept. Progress is kept in this browser.
 */
export default function DatabasePracticeRoom({ initialTab = "drills" }: { initialTab?: Tab }) {
  const [progress, setProgress] = useState<Progress>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [missionId, setMissionId] = useState(SQL_MISSIONS[0].id);
  const [buildId, setBuildId] = useState<ErBuildId>("notation");
  const [drillTopic, setDrillTopic] = useState<DbDrillTopic | "all">("all");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) ?? "null") as Progress | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setProgress({ ...EMPTY, ...saved });
    } catch {
      /* start fresh */
    }
    setLoaded(true);
  }, []);

  // A link such as #manufacturing opens that module (also when the hash arrives after a redirect).
  useEffect(() => {
    const fromHash = () => {
      const hash = window.location.hash.slice(1) as Tab;
      if (TABS.some((t) => t.id === hash)) setTab(hash);
    };
    fromHash();
    const id = window.setTimeout(fromHash, 300);
    window.addEventListener("hashchange", fromHash);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("hashchange", fromHash);
    };
  }, []);

  const update = (fn: (p: Progress) => Progress) =>
    setProgress((p) => {
      const next = fn(p);
      try {
        localStorage.setItem(STORAGE, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });

  const onBuild = (id: ErBuildId) => (correct: number, total: number, verdicts: Map<string, Verdict>) => {
    const phases = finishedPhases(ER_BUILD_MODELS[id], verdicts);
    update((p) => {
      const old = p.builds[id];
      if (old && old.correct === correct && old.phases.join() === phases.join()) return p;
      return { ...p, builds: { ...p.builds, [id]: { phases, complete: correct === total, correct, total } } };
    });
  };

  const covered = useMemo(() => {
    const s = new Set<string>();
    for (const d of DB_DRILLS) if (progress.drills[d.id]) d.concepts.forEach((c) => s.add(c));
    for (const m of SQL_MISSIONS) m.tasks.forEach((t, i) => progress.sql[m.id]?.[i] && t.concepts.forEach((c) => s.add(c)));
    for (const b of ER_BUILDS) {
      const pr = progress.builds[b.id];
      if (!pr) continue;
      for (const ph of pr.phases) buildConcepts(ER_BUILD_MODELS[b.id], ph as never).forEach((c) => s.add(c));
      if (pr.complete && (b.id === "hospital" || b.id === "manufacturing")) s.add("model-a-scenario");
    }
    return s;
  }, [progress]);

  const sources = useMemo(() => {
    const m = new Map<string, { label: string; go: () => void }[]>();
    const add = (c: string, label: string, go: () => void) => {
      const list = m.get(c) ?? [];
      if (!list.some((x) => x.label === label)) list.push({ label, go });
      m.set(c, list);
    };
    for (const d of DB_DRILLS) for (const c of d.concepts) add(c, "Drills", () => (setDrillTopic(d.topic), setTab("drills")));
    for (const ms of SQL_MISSIONS) for (const t of ms.tasks) for (const c of t.concepts) add(c, ms.title, () => (setMissionId(ms.id), setTab("sql")));
    for (const b of ["notation", "company"] as ErBuildId[])
      for (const c of ["entity", "weak-entity", "attr-key", "partial-key", "attr-multi", "attr-derived", "attr-simple", "attr-composite", "relationship", "cardinality", "participation", "identifying-rel", "recursive", "rel-attr", "chen-notation", "degree"])
        if (b === "company" || c !== "recursive") add(c, `ER build: ${ER_BUILDS.find((x) => x.id === b)!.title}`, () => (setBuildId(b), setTab("er")));
    add("model-a-scenario", "Hospital assignment", () => setTab("hospital"));
    add("model-a-scenario", "Manufacturing assignment", () => setTab("manufacturing"));
    return m;
  }, []);

  const drillsRight = DB_DRILLS.filter((d) => progress.drills[d.id]).length;
  const sqlTasks = SQL_MISSIONS.reduce((n, m) => n + m.tasks.length, 0);
  const sqlDone = SQL_MISSIONS.reduce((n, m) => n + m.tasks.filter((_, i) => progress.sql[m.id]?.[i]).length, 0);
  const buildsDone = ER_BUILDS.filter((b) => progress.builds[b.id]?.complete).length;
  const mission = SQL_MISSIONS.find((m) => m.id === missionId)!;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-2xl border border-card-border bg-card p-5 sm:grid-cols-2 sm:p-6">
        <Bar value={covered.size} total={DB_CONCEPTS.length} label="Concepts covered" />
        <Bar value={drillsRight} total={DB_DRILLS.length} label="Drills answered correctly" />
        <Bar value={sqlDone} total={sqlTasks} label="SQL tasks done" />
        <Bar value={buildsDone} total={ER_BUILDS.length} label="ER diagrams built correctly" />
      </div>

      <div role="tablist" aria-label="Practice room sections" className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button key={t.id} id={`dbtab-${t.id}`} role="tab" aria-selected={tab === t.id} aria-controls="db-room-panel" type="button" className={chip(tab === t.id)} onClick={() => setTab(t.id)}>
            {t.extra && <span className="mr-1 text-xs opacity-80">extra ·</span>}
            {t.label}
          </button>
        ))}
        <button
          type="button"
          className="ml-auto text-sm text-secondary hover:text-accent hover:underline"
          onClick={() => {
            if (!window.confirm("Clear all your practice-room progress, including your ER builds, in this browser?")) return;
            update(() => EMPTY);
            for (const b of ER_BUILDS) localStorage.removeItem(builderKey(b.id));
            window.location.reload();
          }}
        >
          Reset progress
        </button>
      </div>

      <div id="db-room-panel" role="tabpanel" aria-labelledby={`dbtab-${tab}`}>
        {tab === "drills" && (
          <Drills progress={progress} topic={drillTopic} setTopic={setDrillTopic} onRight={(id) => update((p) => ({ ...p, drills: { ...p.drills, [id]: true } }))} />
        )}

        {tab === "sql" && (
          <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
            <nav aria-label="SQL missions" className="space-y-1.5">
              {SQL_MISSIONS.map((m) => {
                const d = m.tasks.filter((_, i) => progress.sql[m.id]?.[i]).length;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-current={m.id === missionId}
                    onClick={() => setMissionId(m.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${m.id === missionId ? "border-accent bg-accent/10" : "border-card-border hover:border-accent"}`}
                  >
                    <span className="text-heading">{m.title}</span>
                    <span className={`shrink-0 text-xs ${d === m.tasks.length ? "font-semibold text-success" : "text-secondary"}`}>
                      {d}/{m.tasks.length}
                    </span>
                  </button>
                );
              })}
            </nav>
            <section aria-labelledby="mission-h" className="min-w-0 space-y-3">
              <div>
                <h2 id="mission-h" className="text-2xl font-semibold text-heading">
                  {mission.title}
                </h2>
                <p className="text-body">{mission.summary}</p>
              </div>
              {loaded && (
                <SqlLab key={mission.id} mission={mission} remembered={progress.sql[mission.id]} onProgress={(done) => update((p) => ({ ...p, sql: { ...p.sql, [mission.id]: done } }))} />
              )}
            </section>
          </div>
        )}

        {tab === "er" && (
          <div className="space-y-4">
            <p className="text-body">
              Build ER diagrams yourself, guided phase by phase: place each part, choose its Chen shape, connect it and set each relationship&apos;s
              cardinality and participation. Check your work at any point. The two assignments are separate modules (see the extra tabs).
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Diagram to build">
              {ER_BUILDS.filter((b) => b.id === "notation" || b.id === "company").map((b) => {
                const pr = progress.builds[b.id];
                return (
                  <button key={b.id} type="button" aria-pressed={buildId === b.id} className={chip(buildId === b.id)} onClick={() => setBuildId(b.id)}>
                    {b.title}
                    {pr && <span className="ml-1.5 text-xs opacity-80">{pr.complete ? "✓" : `${pr.correct}/${pr.total}`}</span>}
                  </button>
                );
              })}
            </div>
            <p className="text-sm text-secondary">{ER_BUILDS.find((b) => b.id === buildId)!.summary}</p>
            {loaded && <ERBuilder key={buildId} model={ER_BUILD_MODELS[buildId]} storageKey={builderKey(buildId)} onProgress={onBuild(buildId)} />}
            <details className="rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
              <summary className="cursor-pointer font-medium text-heading">See the finished diagram</summary>
              <div className="mt-2">
                <ERDiagram name={buildId === "notation" ? "notation" : "company"} startComplete />
              </div>
            </details>
          </div>
        )}

        {tab === "constraints" && (
          <div className="space-y-3">
            <p className="text-body">
              Insert and delete rows in EMPLOYEE and DEPARTMENT and watch which constraint each change breaks: domain, key, entity integrity or
              referential integrity, and what RESTRICT, CASCADE and SET NULL do on delete. For the same rules in SQL, try the &ldquo;Break the
              constraints&rdquo; SQL mission.
            </p>
            <ConstraintLab />
          </div>
        )}

        {tab === "hospital" && loaded && <AssignmentModule a={hospitalAssignment} buildId="hospital" progress={progress} onBuild={onBuild("hospital")} />}
        {tab === "manufacturing" && loaded && <AssignmentModule a={manufacturingAssignment} buildId="manufacturing" progress={progress} onBuild={onBuild("manufacturing")} />}

        {tab === "coverage" && (
          <div className="space-y-6">
            <p className="text-body">Every idea the course examines. A tick means you have practised it successfully; the links take you to where to practise the rest.</p>
            {DB_GROUPS.map((grp) => {
              const list = DB_CONCEPTS.filter((c) => c.group === grp.id);
              const k = list.filter((c) => covered.has(c.id)).length;
              return (
                <section key={grp.id} aria-labelledby={`dbcov-${grp.id}`} className="rounded-2xl border border-card-border bg-card p-5">
                  <div className="mb-3 flex items-baseline justify-between">
                    <h3 id={`dbcov-${grp.id}`} className="text-lg font-semibold text-heading">
                      {grp.label}
                    </h3>
                    <span className={`text-sm ${k === list.length ? "font-semibold text-success" : "text-secondary"}`}>
                      {k} / {list.length}
                    </span>
                  </div>
                  <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                    {list.map((c) => {
                      const ok = covered.has(c.id);
                      return (
                        <li key={c.id} className="flex gap-2 text-sm">
                          <span aria-hidden className={ok ? "text-success" : "text-secondary"}>
                            {ok ? "✓" : "○"}
                          </span>
                          <span>
                            <span className={ok ? "text-body" : "text-heading"}>{c.label}</span>
                            <span className="sr-only">{ok ? " (covered)" : " (not yet)"}</span>
                            {!ok &&
                              (sources.get(c.id) ?? []).slice(0, 2).map((s) => (
                                <button key={s.label} type="button" className="ml-1.5 text-xs font-medium text-accent hover:underline" onClick={s.go}>
                                  {s.label} ▸
                                </button>
                              ))}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/** An assignment as an extra module: requirements, the finished diagram, a guided build and the decisions quiz. */
function AssignmentModule({
  a,
  buildId,
  progress,
  onBuild,
}: {
  a: ERAssignment;
  buildId: ErBuildId;
  progress: Progress;
  onBuild: (correct: number, total: number, verdicts: Map<string, Verdict>) => void;
}) {
  const [view, setView] = useState<"build" | "model" | "quiz">("build");
  const pr = progress.builds[buildId];
  const groups = [...new Set(a.items.map((i) => i.group))];
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold text-heading">{a.title}</h2>
        <p className="text-body">{a.intro}</p>
      </div>
      <details className="rounded-[var(--radius-sm)] border border-card-border bg-card px-3 py-2 text-sm" open>
        <summary className="cursor-pointer font-medium text-heading">The requirements</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-body">
          {a.requirements.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </details>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Mode">
        <button type="button" aria-pressed={view === "build"} className={chip(view === "build")} onClick={() => setView("build")}>
          Work it out yourself {pr && <span className="ml-1 text-xs opacity-80">{pr.complete ? "✓" : `${pr.correct}/${pr.total}`}</span>}
        </button>
        <button type="button" aria-pressed={view === "model"} className={chip(view === "model")} onClick={() => setView("model")}>
          Finished diagram &amp; explanation
        </button>
        <button type="button" aria-pressed={view === "quiz"} className={chip(view === "quiz")} onClick={() => setView("quiz")}>
          Decisions quiz
        </button>
      </div>

      {view === "build" && (
        <ERBuilder model={ER_BUILD_MODELS[buildId]} storageKey={builderKey(buildId)} requirements={a.requirements} onProgress={onBuild} />
      )}

      {view === "model" && (
        <div className="space-y-4">
          <p className="text-sm text-secondary">Build it step by step, click any shape for what it means and why, or open it full screen.</p>
          <ERDiagram name={buildId === "hospital" ? "hospital" : "manufacturing"} />
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-heading">The decisions, explained</h3>
            {groups.map((grp) => (
              <section key={grp} className="space-y-2">
                <h4 className="text-sm font-semibold uppercase tracking-wide text-secondary">{grp}</h4>
                <ul className="space-y-2">
                  {a.items
                    .filter((i) => i.group === grp)
                    .map((i) => (
                      <li key={i.id} className="rounded-[var(--radius-sm)] border border-card-border bg-card p-3 text-sm">
                        <p className="font-mono font-semibold text-heading">{i.prompt}</p>
                        <p className="mt-0.5 text-xs italic text-secondary">“{i.requirement}”</p>
                        <p className="mt-1 text-body">
                          {i.fields.map((f) => `${f.label}: ${f.answer}${f.accept?.length ? ` (also accepted: ${f.accept.join(", ")})` : ""}`).join(" · ")}
                        </p>
                        <p className="mt-1 text-body">{i.explanation}</p>
                      </li>
                    ))}
                </ul>
              </section>
            ))}
            {a.assumptions && (
              <section className="space-y-1">
                <h4 className="text-sm font-semibold uppercase tracking-wide text-secondary">Assumptions in the model answer</h4>
                <ul className="list-disc space-y-1 pl-5 text-sm text-body">
                  {a.assumptions.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}

      {view === "quiz" && <ERChoiceQuiz assignment={a} />}
    </div>
  );
}

function Drills({ progress, topic, setTopic, onRight }: { progress: Progress; topic: DbDrillTopic | "all"; setTopic: (t: DbDrillTopic | "all") => void; onRight: (id: string) => void }) {
  const [kind, setKind] = useState<"all" | "mcq" | "blank">("all");
  const [onlyMissed, setOnlyMissed] = useState(false);
  const [pos, setPos] = useState(0);
  const [answer, setAnswer] = useState<string | number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ right: 0, tried: 0 });
  // The queue is fixed when the filters change, so answering doesn't reshuffle it.
  const [snapshot, setSnapshot] = useState(progress.drills);
  const pool = useMemo(
    () => DB_DRILLS.filter((d) => (topic === "all" || d.topic === topic) && (kind === "all" || (kind === "mcq" ? !!d.options : !d.options)) && (!onlyMissed || !snapshot[d.id])),
    [topic, kind, onlyMissed, snapshot]
  );
  const restart = () => {
    setSnapshot(progress.drills);
    setPos(0);
    setAnswer(null);
    setChecked(false);
    setScore({ right: 0, tried: 0 });
  };
  const d: DbDrill | undefined = pool[pos];
  const right = !!d && checked && answer !== null && isDbDrillCorrect(d, answer);
  const check = (given: string | number) => {
    if (!d || checked || given === "") return;
    setAnswer(given);
    setChecked(true);
    const okk = isDbDrillCorrect(d, given);
    setScore((s) => ({ right: s.right + (okk ? 1 : 0), tried: s.tried + 1 }));
    if (okk) onRight(d.id);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Topic">
          {[{ id: "all" as const, label: "All topics" }, ...DB_DRILL_TOPICS].map((x) => (
            <button key={x.id} type="button" aria-pressed={topic === x.id} className={chip(topic === x.id)} onClick={() => (setTopic(x.id), restart())}>
              {x.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Question type">
          {(
            [
              ["all", "Both types"],
              ["mcq", "Multiple choice"],
              ["blank", "Fill in the blank"],
            ] as const
          ).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={kind === k} className={chip(kind === k)} onClick={() => (setKind(k), restart())}>
              {label}
            </button>
          ))}
          <label className="ml-1 flex items-center gap-2 text-sm text-body">
            <input type="checkbox" className="accent-[var(--accent)]" checked={onlyMissed} onChange={(e) => (setOnlyMissed(e.target.checked), restart())} />
            Only ones I haven&apos;t got right yet
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-card-border bg-card p-5 sm:p-6">
        {!d ? (
          <div className="space-y-3 text-center">
            <p className="text-lg font-semibold text-heading">{pool.length ? "End of this set" : "Nothing left in this set"}</p>
            {score.tried > 0 && (
              <p className="text-body">
                You scored {score.right} out of {score.tried} ({Math.round((score.right / score.tried) * 100)}%).
              </p>
            )}
            <button type="button" className={btn} onClick={restart}>
              Start again
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-between text-sm text-secondary">
              <span>
                Question {pos + 1} of {pool.length} · {d.options ? "Multiple choice" : "Fill in the blank"}
                {d.topic === "midsem" ? " · from the 2026 midsem" : ""}
              </span>
              <span>
                Score {score.right}/{score.tried}
              </span>
            </div>
            <p className="text-lg text-heading">{d.prompt}</p>
            {d.options ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {d.options.map((o, i) => {
                  let style = "border-card-border hover:border-accent";
                  if (checked && i === d.correct) style = "border-success bg-success/10 text-success";
                  else if (checked && i === answer) style = "border-error bg-error/10 text-error";
                  return (
                    <button key={i} type="button" disabled={checked} onClick={() => check(i)} className={`rounded-xl border px-3 py-2 text-left text-sm text-body transition-colors ${style}`}>
                      <span className="mr-2 font-semibold">{String.fromCharCode(65 + i)}.</span>
                      {o}
                    </button>
                  );
                })}
              </div>
            ) : (
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  check(String(answer ?? "").trim());
                }}
              >
                <label htmlFor="db-drill-answer" className="sr-only">
                  Your answer
                </label>
                <input
                  id="db-drill-answer"
                  autoComplete="off"
                  spellCheck={false}
                  value={typeof answer === "string" ? answer : ""}
                  disabled={checked}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-card-border bg-transparent px-3 py-2 text-body outline-none focus:border-accent"
                  placeholder="Type the missing word"
                />
                <button type="submit" className={btn} disabled={checked}>
                  Check
                </button>
              </form>
            )}
            {checked && (
              <div className={`rounded-xl border p-3 text-sm ${right ? "border-success bg-success/10" : "border-error bg-error/10"}`} role="status">
                <p className={`font-semibold ${right ? "text-success" : "text-error"}`}>
                  {right ? "Correct." : d.options ? `The answer is ${String.fromCharCode(65 + (d.correct ?? 0))}.` : `Accepted answer: ${d.answers?.[0]}`}
                </p>
                <p className="mt-1 text-body">{d.explain}</p>
              </div>
            )}
            {checked && (
              <button
                type="button"
                className={btn}
                autoFocus
                onClick={() => {
                  setPos(pos + 1);
                  setAnswer(null);
                  setChecked(false);
                }}
              >
                Next question
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
