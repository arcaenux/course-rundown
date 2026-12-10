"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import LinuxTerminal from "./LinuxTerminal";
import { DRILLS, DRILL_TOPICS, isDrillCorrect, type Drill, type DrillTopic } from "@/lib/linux/drills";
import { CONCEPTS, CONCEPT_GROUPS, MISSIONS } from "@/lib/linux/practiceRoom";
import { EMPTY_PROGRESS, SOURCES, coveredConcepts, shortcutKey, type RoomProgress } from "@/lib/linux/roomCoverage";
import { SHORTCUTS, SHORTCUT_AREAS, comboFromEvent, normaliseCombo, type Shortcut, type ShortcutArea } from "@/lib/linux/shortcuts";

const STORAGE = "csm255-practice-room-v1";
type Tab = "missions" | "drills" | "shortcuts" | "coverage";
const TABS: { id: Tab; label: string }[] = [
  { id: "missions", label: "Terminal missions" },
  { id: "drills", label: "Exam drills" },
  { id: "shortcuts", label: "Shortcut trainer" },
  { id: "coverage", label: "Coverage map" },
];

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-sm transition-colors ${on ? "border-accent bg-accent text-accent-contrast" : "border-card-border text-body hover:border-accent"}`;
const btn = "rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";
const btnGhost = "rounded-full border border-card-border px-5 py-2 text-sm font-semibold text-body transition-colors hover:border-accent";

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
 * The CSM 255 practice room: terminal missions that check themselves, exam drills (MCQ and fill in
 * the blank), a keyboard-shortcut trainer and a coverage map of every concept. Progress is kept in
 * this browser's localStorage.
 */
export default function PracticeRoom() {
  const [progress, setProgress] = useState<RoomProgress>(EMPTY_PROGRESS);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>("missions");
  const [missionId, setMissionId] = useState(MISSIONS[0].id);
  const [drillTopic, setDrillTopic] = useState<DrillTopic | "all">("all");
  const [keyArea, setKeyArea] = useState<ShortcutArea | "all">("all");

  useEffect(() => {
    // localStorage only exists in the browser, so progress is read after hydration.
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) ?? "null") as RoomProgress | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setProgress({ ...EMPTY_PROGRESS, ...saved });
    } catch {
      /* unreadable progress: start fresh */
    }
    setLoaded(true);
  }, []);

  const update = (fn: (p: RoomProgress) => RoomProgress) =>
    setProgress((p) => {
      const next = fn(p);
      try {
        localStorage.setItem(STORAGE, JSON.stringify(next));
      } catch {
        /* storage full or blocked: progress lasts for this visit only */
      }
      return next;
    });

  const covered = useMemo(() => coveredConcepts(progress), [progress]);
  const mission = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
  const missionsDone = MISSIONS.filter((m) => m.tasks.every((_, i) => progress.missions[m.id]?.[i])).length;
  const drillsRight = DRILLS.filter((d) => progress.drills[d.id]).length;
  const keysRight = SHORTCUTS.filter((s) => progress.keys[shortcutKey(s)]).length;

  const goTo = (t: Tab, opts: { mission?: string; topic?: string; area?: string } = {}) => {
    if (opts.mission) setMissionId(opts.mission);
    if (opts.topic) setDrillTopic(opts.topic as DrillTopic);
    if (opts.area) setKeyArea(opts.area as ShortcutArea);
    setTab(t);
    requestAnimationFrame(() => document.getElementById("room-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const reset = () => {
    if (!window.confirm("Clear all your practice-room progress in this browser? Ticked tasks and drill scores will be lost.")) return;
    update(() => EMPTY_PROGRESS);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-2xl border border-card-border bg-card p-5 sm:grid-cols-2 sm:p-6">
        <Bar value={covered.size} total={CONCEPTS.length} label="Concepts covered" />
        <Bar value={missionsDone} total={MISSIONS.length} label="Missions complete" />
        <Bar value={drillsRight} total={DRILLS.length} label="Drills answered correctly" />
        <Bar value={keysRight} total={SHORTCUTS.length} label="Shortcuts known" />
      </div>

      <div role="tablist" aria-label="Practice room sections" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} id={`tab-${t.id}`} role="tab" aria-selected={tab === t.id} aria-controls="room-panel" type="button" className={chip(tab === t.id)} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
        <button type="button" onClick={reset} className="ml-auto text-sm text-secondary hover:text-accent hover:underline">
          Reset progress
        </button>
      </div>

      <div id="room-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="scroll-mt-20">
        {tab === "missions" && (
          <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
            <nav aria-label="Missions" className="space-y-1.5">
              {MISSIONS.map((m) => {
                const done = m.tasks.filter((_, i) => progress.missions[m.id]?.[i]).length;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-current={m.id === mission.id}
                    onClick={() => setMissionId(m.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${m.id === mission.id ? "border-accent bg-accent/10" : "border-card-border hover:border-accent"}`}
                  >
                    <span>
                      <span className="block text-xs text-secondary">{m.week}</span>
                      <span className="text-heading">{m.title}</span>
                    </span>
                    <span className={`shrink-0 text-xs ${done === m.tasks.length ? "font-semibold text-success" : "text-secondary"}`}>
                      {done === m.tasks.length ? "✓ " : ""}
                      {done}/{m.tasks.length}
                    </span>
                  </button>
                );
              })}
            </nav>
            <section aria-labelledby="mission-title" className="min-w-0 space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-secondary">{mission.week}</p>
                <h2 id="mission-title" className="text-2xl font-semibold text-heading">
                  {mission.title}
                </h2>
                <p className="text-body">{mission.summary}</p>
              </div>
              {loaded ? (
                <LinuxTerminal
                  key={mission.id}
                  lab={mission}
                  height={360}
                  remembered={progress.missions[mission.id]}
                  onProgress={(done) => update((p) => ({ ...p, missions: { ...p.missions, [mission.id]: done } }))}
                />
              ) : (
                <div className="h-[360px] rounded-xl border border-card-border bg-card" aria-hidden />
              )}
              <p className="text-sm text-secondary">
                Tasks tick themselves when the terminal sees them done, and stay ticked. Nothing here touches a real computer: the Reset button
                in the terminal starts the machine again without losing your ticks.
              </p>
            </section>
          </div>
        )}

        {tab === "drills" && <Drills progress={progress} update={update} topic={drillTopic} setTopic={setDrillTopic} />}
        {tab === "shortcuts" && <Shortcuts progress={progress} update={update} area={keyArea} setArea={setKeyArea} />}
        {tab === "coverage" && (
          <div className="space-y-6">
            <p className="text-body">
              Every idea, command and option the course expects you to know. A tick means you have practised it successfully; click a link to
              practise the ones still open.
            </p>
            {CONCEPT_GROUPS.map((g) => {
              const list = CONCEPTS.filter((c) => c.group === g.id);
              const n = list.filter((c) => covered.has(c.id)).length;
              return (
                <section key={g.id} aria-labelledby={`cov-${g.id}`} className="rounded-2xl border border-card-border bg-card p-5">
                  <div className="mb-3 flex items-baseline justify-between gap-2">
                    <h3 id={`cov-${g.id}`} className="text-lg font-semibold text-heading">
                      {g.label}
                    </h3>
                    <span className={`text-sm ${n === list.length ? "font-semibold text-success" : "text-secondary"}`}>
                      {n} / {list.length}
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
                          <span className="min-w-0">
                            <span className={ok ? "text-body" : "text-heading"}>{c.label}</span>
                            <span className="sr-only">{ok ? " (covered)" : " (not yet)"}</span>
                            {!ok && (
                              <span className="ml-1.5 inline-flex flex-wrap gap-x-2">
                                {(SOURCES.get(c.id) ?? []).slice(0, 2).map((s) => (
                                  <button
                                    key={s.label}
                                    type="button"
                                    className="text-xs font-medium text-accent hover:underline"
                                    onClick={() =>
                                      s.kind === "mission"
                                        ? goTo("missions", { mission: s.missionId })
                                        : s.kind === "drill"
                                          ? goTo("drills", { topic: s.topic })
                                          : goTo("shortcuts", { area: s.area })
                                    }
                                  >
                                    {s.label} ▸
                                  </button>
                                ))}
                              </span>
                            )}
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

type Update = (fn: (p: RoomProgress) => RoomProgress) => void;

function Drills({ progress, update, topic, setTopic }: { progress: RoomProgress; update: Update; topic: DrillTopic | "all"; setTopic: (t: DrillTopic | "all") => void }) {
  const [kind, setKind] = useState<"all" | "mcq" | "blank">("all");
  const [onlyMissed, setOnlyMissed] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);
  const [pos, setPos] = useState(0);
  const [answer, setAnswer] = useState<string | number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ right: 0, tried: 0 });
  const input = useRef<HTMLInputElement>(null);

  const pool = useMemo(() => {
    const list = DRILLS.filter((d) => (topic === "all" || d.topic === topic) && (kind === "all" || (kind === "mcq" ? !!d.options : !d.options)) && (!onlyMissed || !progress.drills[d.id]));
    if (!order) return list;
    const rank = new Map(order.map((id, i) => [id, i]));
    return [...list].sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
    // progress.drills is left out on purpose: answering a question must not reshuffle the queue under you.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, kind, onlyMissed, order]);

  const restart = () => {
    setPos(0);
    setAnswer(null);
    setChecked(false);
    setScore({ right: 0, tried: 0 });
  };
  const d: Drill | undefined = pool[pos];
  const right = d && checked && answer !== null && isDrillCorrect(d, answer);

  const check = (given: string | number) => {
    if (!d || checked || given === "") return;
    setAnswer(given);
    setChecked(true);
    const ok = isDrillCorrect(d, given);
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), tried: s.tried + 1 }));
    if (ok) update((p) => ({ ...p, drills: { ...p.drills, [d.id]: true } }));
  };
  const next = () => {
    setPos((p) => p + 1);
    setAnswer(null);
    setChecked(false);
    requestAnimationFrame(() => input.current?.focus());
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Topic">
          {[{ id: "all" as const, label: "All topics" }, ...DRILL_TOPICS].map((t) => (
            <button key={t.id} type="button" aria-pressed={topic === t.id} className={chip(topic === t.id)} onClick={() => (setTopic(t.id), restart())}>
              {t.label}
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
          <button
            type="button"
            className="ml-auto text-sm font-medium text-accent hover:underline"
            onClick={() => {
              const ids = DRILLS.map((x) => x.id);
              for (let i = ids.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [ids[i], ids[j]] = [ids[j], ids[i]];
              }
              setOrder(ids);
              restart();
            }}
          >
            Shuffle
          </button>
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
                <label htmlFor="drill-answer" className="sr-only">
                  Your answer
                </label>
                <input
                  id="drill-answer"
                  ref={input}
                  autoComplete="off"
                  spellCheck={false}
                  value={typeof answer === "string" ? answer : ""}
                  disabled={checked}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-card-border bg-transparent px-3 py-2 font-mono text-body outline-none focus:border-accent"
                  placeholder="Type the missing word or command"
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
              <button type="button" className={btn} onClick={next} autoFocus>
                Next question
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Three other actions from the same area, placed around the right one in a fixed order. */
function optionsFor(s: Shortcut, i: number): string[] {
  const others = SHORTCUTS.filter((x) => x.area === s.area && x.action !== s.action);
  const pick = [0, 1, 2].map((k) => others[(i * 7 + k * 5) % others.length].action);
  const unique = [...new Set(pick)];
  const opts = unique.slice(0, 3);
  opts.splice(i % (opts.length + 1), 0, s.action);
  return opts;
}

function Shortcuts({ progress, update, area, setArea }: { progress: RoomProgress; update: Update; area: ShortcutArea | "all"; setArea: (a: ShortcutArea | "all") => void }) {
  const [mode, setMode] = useState<"press" | "meaning">("press");
  const [pos, setPos] = useState(0);
  const [given, setGiven] = useState("");
  const [result, setResult] = useState<null | boolean>(null);
  const list = SHORTCUTS.filter((s) => area === "all" || s.area === area);
  const s = list[pos % Math.max(1, list.length)];
  const idx = SHORTCUTS.indexOf(s);
  const areaInfo = SHORTCUT_AREAS.find((a) => a.id === s?.area);

  const restart = () => {
    setPos(0);
    setGiven("");
    setResult(null);
  };
  const judge = (ok: boolean) => {
    setResult(ok);
    if (ok) update((p) => ({ ...p, keys: { ...p.keys, [shortcutKey(s)]: true } }));
  };
  const next = () => {
    setPos((p) => p + 1);
    setGiven("");
    setResult(null);
  };

  return (
    <div className="space-y-5">
      <p className="rounded-xl border border-card-border bg-card p-3 text-sm text-body">
        These are Ubuntu 24.04&apos;s standard shortcuts (GNOME desktop, GNOME Terminal, Bash, nano and less). The lecturer&apos;s own
        Keyboard Shortcuts slides weren&apos;t available, so check this list against them; if they show a different shortcut, learn theirs
        for the exam.
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Where the shortcut works">
        {[{ id: "all" as const, label: "Everywhere" }, ...SHORTCUT_AREAS].map((a) => (
          <button key={a.id} type="button" aria-pressed={area === a.id} className={chip(area === a.id)} onClick={() => (setArea(a.id), restart())}>
            {a.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Drill type">
        <button type="button" aria-pressed={mode === "press"} className={chip(mode === "press")} onClick={() => (setMode("press"), restart())}>
          Give the keys
        </button>
        <button type="button" aria-pressed={mode === "meaning"} className={chip(mode === "meaning")} onClick={() => (setMode("meaning"), restart())}>
          What does it do?
        </button>
      </div>

      {s && (
        <div className="space-y-4 rounded-2xl border border-card-border bg-card p-5 sm:p-6">
          <div className="flex justify-between text-sm text-secondary">
            <span>
              {areaInfo?.label} · {(pos % list.length) + 1} of {list.length}
            </span>
            <span>{progress.keys[shortcutKey(s)] ? "✓ known" : ""}</span>
          </div>
          {mode === "press" ? (
            <>
              <p className="text-lg text-heading">{s.action}</p>
              <p className="text-sm text-secondary">{areaInfo?.note}</p>
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (result === null && given.trim()) judge(normaliseCombo(given) === normaliseCombo(s.combo));
                }}
              >
                <label htmlFor="combo" className="sr-only">
                  The keys
                </label>
                <input
                  id="combo"
                  autoComplete="off"
                  spellCheck={false}
                  value={given}
                  disabled={result !== null}
                  placeholder="Press the keys here, or type them (e.g. Ctrl+Alt+T)"
                  onChange={(e) => setGiven(e.target.value)}
                  onKeyDown={(e) => {
                    const hasMod = e.ctrlKey || e.altKey || e.metaKey;
                    const special = /^(F\d+|Tab|Escape|Arrow\w+|Page\w+|Print|PrintScreen)$/.test(e.key);
                    if (!hasMod && !special) return;
                    if (e.key === "Enter") return;
                    const c = comboFromEvent(e.nativeEvent);
                    if (!c) return;
                    e.preventDefault();
                    setGiven(c);
                  }}
                  className="min-w-0 flex-1 rounded-xl border border-card-border bg-transparent px-3 py-2 font-mono text-body outline-none focus:border-accent"
                />
                <button type="submit" className={btn} disabled={result !== null || !given.trim()}>
                  Check
                </button>
              </form>
              <p className="text-xs text-secondary">
                Pressed keys are captured where the browser allows it. Your system keeps some (Super, Alt+Tab, Ctrl+Alt+T, Ctrl+Alt+Delete):
                type those as text, e.g. <kbd>Super+L</kbd>. For a single letter such as less&apos;s q, just type it.{" "}
                <strong className="text-heading">Don&apos;t press Ctrl+W, Ctrl+Shift+W or Ctrl+Shift+Q here: your browser may close the tab. Type them instead.</strong>
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-secondary">What does this do in {areaInfo?.label.toLowerCase()}?</p>
              <p className="font-mono text-2xl text-heading">
                {s.combo.split("+").map((k, i) => (
                  <span key={i}>
                    {i > 0 && " + "}
                    <kbd className="rounded-md border border-card-border px-2 py-0.5">{k}</kbd>
                  </span>
                ))}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {optionsFor(s, idx).map((o) => {
                  let style = "border-card-border hover:border-accent";
                  if (result !== null && o === s.action) style = "border-success bg-success/10 text-success";
                  else if (result === false && o === given) style = "border-error bg-error/10 text-error";
                  return (
                    <button
                      key={o}
                      type="button"
                      disabled={result !== null}
                      onClick={() => {
                        setGiven(o);
                        judge(o === s.action);
                      }}
                      className={`rounded-xl border px-3 py-2 text-left text-sm text-body transition-colors ${style}`}
                    >
                      {o}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {result !== null && (
            <div className={`rounded-xl border p-3 text-sm ${result ? "border-success bg-success/10" : "border-error bg-error/10"}`} role="status">
              <p className={`font-semibold ${result ? "text-success" : "text-error"}`}>{result ? "Correct." : "Not quite."}</p>
              <p className="mt-1 text-body">
                <kbd className="font-mono">{s.combo}</kbd>: {s.action}.
              </p>
            </div>
          )}
          {result !== null && (
            <button type="button" className={btn} onClick={next} autoFocus>
              Next shortcut
            </button>
          )}
        </div>
      )}

      <details className="rounded-2xl border border-card-border bg-card p-5">
        <summary className="cursor-pointer font-semibold text-heading">All shortcuts in this set ({list.length})</summary>
        <table className="mt-3 w-full text-left text-sm">
          <thead>
            <tr className="text-secondary">
              <th className="py-1 pr-4 font-medium">Keys</th>
              <th className="py-1 pr-4 font-medium">Action</th>
              <th className="py-1 font-medium">Where</th>
            </tr>
          </thead>
          <tbody>
            {list.map((x) => (
              <tr key={shortcutKey(x)} className="border-t border-card-border">
                <td className="py-1.5 pr-4 font-mono text-heading">{x.combo}</td>
                <td className="py-1.5 pr-4 text-body">{x.action}</td>
                <td className="py-1.5 text-secondary">{SHORTCUT_AREAS.find((a) => a.id === x.area)?.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <button type="button" className={btnGhost} onClick={restart}>
        Start this set again
      </button>
    </div>
  );
}
