"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { LABS, type Lab } from "@/lib/linux/labs";
import { complete, createShell, prompt, run, saveFile, signalForeground, type EditRequest, type OutLine, type RunResult, type Seg, type ShellState } from "@/lib/linux/shell";
import NanoEditor from "./NanoEditor";

type EntryBody = { kind: "cmd"; p: ReturnType<typeof prompt>; text: string } | { kind: "out"; line: OutLine } | { kind: "input"; text: string };
type Entry = EntryBody & { id: number };

const SEG_CLASS: Record<NonNullable<Seg["c"]>, string> = {
  dir: "font-bold text-[#6cb4ff]",
  exe: "font-bold text-[#8ae234]",
  err: "text-[#ff8b8b]",
  dim: "text-[#8b8fa3]",
  ok: "text-[#8ae234]",
  sticky: "bg-[#4e9a06] text-[#11131a]",
  suid: "bg-[#cc0000] text-white",
};

function Prompt({ p }: { p: ReturnType<typeof prompt> }) {
  return (
    <span className="whitespace-pre">
      <span className="font-bold text-[#8ae234]">
        {p.user}@{p.host}
      </span>
      <span className="text-[#d3d7cf]">:</span>
      <span className="font-bold text-[#6cb4ff]">{p.path}</span>
      <span className="text-[#d3d7cf]">{p.symbol} </span>
    </span>
  );
}

/**
 * A practice Ubuntu terminal that runs in the browser (see lib/linux/shell.ts).
 * Pick a preset with `lab`: it can seed files, start as another user, suggest commands
 * and list tasks that tick themselves off as the shell's state changes.
 *
 * Keys: Enter runs, ↑/↓ walk the history, Tab completes, Ctrl+L clears, Ctrl+C cancels (or interrupts
 * a foreground job), Ctrl+Z suspends a foreground job, Ctrl+D finishes keyboard input for commands like
 * `cat > notes.txt`, Ctrl+A / Ctrl+E jump to the start / end of the line, Ctrl+U / Ctrl+K cut before /
 * after the cursor, and Ctrl+R searches the history. `nano FILE` opens a small nano editor.
 *
 * `lab` is a preset name from lib/linux/labs.ts, or (from a client component) a Lab object.
 * Ticked tasks stay ticked; `remembered` restores ticks from an earlier visit and `onProgress`
 * reports them.
 */
export default function LinuxTerminal({
  lab = "free",
  height = 340,
  remembered,
  onProgress,
}: {
  lab?: keyof typeof LABS | string | Lab;
  height?: number;
  remembered?: boolean[];
  onProgress?: (done: boolean[]) => void;
}) {
  const preset = typeof lab === "string" ? (LABS[lab] ?? LABS.free) : lab;
  const fresh = useMemo(() => () => createShell({ user: preset.user, cwd: preset.cwd, setup: preset.setup }), [preset]);
  const [state, setStateRaw] = useState<ShellState>(fresh);
  const [ever, setEver] = useState<boolean[]>(() => remembered ?? []);
  const everRef = useRef<boolean[]>(remembered ?? []);
  const [keys, setKeys] = useState<string[]>([]);
  const [fgJob, setFgJob] = useState<NonNullable<RunResult["foreground"]> | null>(null);
  const [editor, setEditor] = useState<EditRequest | null>(null);
  const [search, setSearch] = useState<{ q: string; skip: number } | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<{ line: string; text: string[] } | null>(null);
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [hints, setHints] = useState<Record<number, boolean>>({});
  const nextId = useRef(0);
  const root = useRef<HTMLElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const wasEditing = useRef(false);
  const lastBatch = useRef<number>(-1);

  /** Ticks every task that passes now; ticked tasks stay ticked. */
  const evaluate = (next: ShellState, k: string[]) => {
    const tasks = preset.tasks ?? [];
    if (!tasks.length) return;
    const prev = everRef.current;
    const merged = tasks.map((t, i) => !!prev[i] || t.check({ ...next, keys: k }));
    if (merged.some((v, i) => v !== !!prev[i])) {
      everRef.current = merged;
      setEver(merged);
      onProgress?.(merged);
    }
  };
  const setState = (next: ShellState) => {
    setStateRaw(next);
    evaluate(next, keys);
  };
  /** Records a keyboard shortcut, for tasks that practise them. */
  const noteKey = (k: string) => {
    if (keys.includes(k)) return;
    const nk = [...keys, k];
    setKeys(nk);
    evaluate(state, nk);
  };
  const done = useMemo(() => (preset.tasks ?? []).map((t, i) => !!ever[i] || t.check({ ...state, keys })), [preset, state, ever, keys]);
  const doneCount = done.filter(Boolean).length;
  const prevDone = useRef<boolean[]>(done);

  const push = (items: EntryBody[]) => {
    lastBatch.current = nextId.current;
    setEntries((e) => [...e, ...items.map((x) => ({ ...x, id: nextId.current++ }))]);
  };

  useEffect(() => {
    screen.current?.scrollTo({ top: screen.current.scrollHeight });
  }, [entries, pending]);

  // Animate new output lines, ticked tasks and the progress bar.
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      const fresh = q(`[data-entry]`).filter((el) => Number((el as HTMLElement).dataset.entry) >= lastBatch.current);
      if (fresh.length) gsap.from(fresh, { autoAlpha: 0, x: -6, duration: 0.22, stagger: 0.025, ease: "power1.out" });
      const errs = fresh.filter((el) => el.querySelector(".t-err"));
      if (errs.length) gsap.fromTo(errs, { backgroundColor: "rgba(255,90,90,0.18)" }, { backgroundColor: "rgba(255,90,90,0)", duration: 0.8 });
    },
    { scope: root, dependencies: [entries.length] }
  );
  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      gsap.to(q(".lt-progress"), { scaleX: preset.tasks?.length ? doneCount / preset.tasks.length : 0, duration: 0.6, ease: "power2.out" });
      done.forEach((d, i) => {
        if (d && !prevDone.current[i] && !prefersReducedMotion()) {
          gsap.fromTo(q(`[data-task="${i}"] .lt-tick`), { scale: 0, rotate: -90 }, { scale: 1, rotate: 0, duration: 0.5, ease: "back.out(2.5)" });
          gsap.fromTo(q(`[data-task="${i}"]`), { backgroundColor: "rgba(138,226,52,0.25)" }, { backgroundColor: "rgba(138,226,52,0)", duration: 1.2 });
        }
      });
      prevDone.current = done;
    },
    { scope: root, dependencies: [doneCount] }
  );

  useGSAP(
    () => {
      if (!fgJob || prefersReducedMotion()) return;
      gsap.to(gsap.utils.selector(root)(".lt-spin"), { rotate: 360, repeat: -1, duration: 1.6, ease: "none" });
    },
    { scope: root, dependencies: [fgJob] }
  );

  const execute = (line: string, stdin?: string) => {
    const p = prompt(state);
    const r = run(state, line, stdin === undefined ? {} : { stdin });
    if (r.needsInput) {
      push([{ kind: "cmd", p, text: line }]);
      setPending({ line, text: [] });
      return;
    }
    if (r.clear) {
      setEntries([]);
      setState(r.state);
      return;
    }
    const items: EntryBody[] = stdin === undefined ? [{ kind: "cmd", p, text: line }] : [];
    for (const l of r.lines) items.push({ kind: "out", line: l });
    push(items);
    setState(r.state);
    if (r.foreground) setFgJob(r.foreground);
    if (r.edit) setEditor(r.edit);
  };

  // Back at the prompt after leaving nano: the input only exists again once the editor is gone.
  useEffect(() => {
    if (editor) wasEditing.current = true;
    else if (wasEditing.current) {
      wasEditing.current = false;
      field.current?.focus();
    }
  }, [editor]);

  /** Ends or suspends the foreground job (Ctrl+C, Ctrl+Z, or it finishing). */
  const stopForeground = (sig: "INT" | "TSTP" | "DONE") => {
    if (!fgJob) return;
    const r = signalForeground(state, sig);
    push(r.lines.map((line) => ({ kind: "out" as const, line })));
    setState(r.state);
    setFgJob(null);
    requestAnimationFrame(() => field.current?.focus());
  };

  // A short foreground job (sleep 5) finishes by itself.
  useEffect(() => {
    if (!fgJob || fgJob.seconds <= 0 || fgJob.seconds > 15) return;
    const t = setTimeout(() => stopForeground("DONE"), fgJob.seconds * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fgJob]);

  const searchMatch = (q: string, skip: number) => {
    if (!q) return undefined;
    const hits = [...cmdHistory].reverse().filter((h) => h.includes(q));
    return hits[Math.min(skip, hits.length - 1)];
  };

  const submit = () => {
    if (search) {
      const m = searchMatch(search.q, search.skip);
      setSearch(null);
      setInput("");
      if (m) {
        setCmdHistory((h) => [...h, m]);
        execute(m);
      }
      return;
    }
    if (pending) {
      push([{ kind: "input", text: input }]);
      setPending({ ...pending, text: [...pending.text, input] });
      setInput("");
      return;
    }
    const line = input;
    setInput("");
    setHistIdx(null);
    if (line.trim()) setCmdHistory((h) => [...h, line]);
    if (!line.trim()) {
      push([{ kind: "cmd", p: prompt(state), text: "" }]);
      return;
    }
    execute(line);
  };

  const finishInput = () => {
    if (!pending) return;
    const text = [...pending.text, ...(input ? [input] : [])];
    if (input) push([{ kind: "input", text: input }]);
    setInput("");
    setPending(null);
    execute(pending.line, text.length ? text.join("\n") + "\n" : "");
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    if (fgJob) {
      // The job owns the terminal: only Ctrl+C and Ctrl+Z reach it.
      if (e.ctrlKey && (e.key === "c" || e.key === "z")) {
        e.preventDefault();
        noteKey(e.key === "c" ? "Ctrl+C" : "Ctrl+Z");
        stopForeground(e.key === "c" ? "INT" : "TSTP");
      } else if (e.key.length === 1 || e.key === "Enter" || e.key === "Backspace") e.preventDefault();
      return;
    }
    if (search) {
      if (e.ctrlKey && e.key === "r") {
        e.preventDefault();
        noteKey("Ctrl+R");
        setSearch({ ...search, skip: search.skip + 1 });
      } else if (e.key === "Escape" || e.key === "ArrowRight" || e.key === "ArrowLeft" || (e.ctrlKey && e.key === "g")) {
        e.preventDefault();
        const m = e.ctrlKey ? undefined : searchMatch(search.q, search.skip);
        setSearch(null);
        setInput(m ?? "");
      } else if (e.ctrlKey && e.key === "c") {
        e.preventDefault();
        setSearch(null);
        setInput("");
      } else if (e.key === "Enter") {
        e.preventDefault();
        submit();
      }
      return;
    }
    if (e.ctrlKey && !e.shiftKey && ["a", "e", "u", "k", "r"].includes(e.key)) {
      e.preventDefault();
      const pos = el.selectionStart ?? input.length;
      noteKey(`Ctrl+${e.key.toUpperCase()}`);
      if (e.key === "a") el.setSelectionRange(0, 0);
      else if (e.key === "e") el.setSelectionRange(input.length, input.length);
      else if (e.key === "u") {
        setInput(input.slice(pos));
        requestAnimationFrame(() => el.setSelectionRange(0, 0));
      } else if (e.key === "k") setInput(input.slice(0, pos));
      else if (e.key === "r" && !pending) {
        setSearch({ q: "", skip: 0 });
        setInput("");
      }
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "d" && e.ctrlKey) {
      e.preventDefault();
      if (pending) noteKey("Ctrl+D");
      finishInput();
    } else if (e.key === "c" && e.ctrlKey && !window.getSelection()?.toString()) {
      e.preventDefault();
      noteKey("Ctrl+C");
      if (pending) setPending(null);
      push([{ kind: "cmd", p: prompt(state), text: input + "^C" }]);
      setInput("");
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      noteKey("Ctrl+L");
      setEntries([]);
    } else if (e.key === "ArrowUp" && !pending) {
      e.preventDefault();
      if (!cmdHistory.length) return;
      noteKey("Up");
      const i = histIdx === null ? cmdHistory.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(i);
      setInput(cmdHistory[i]);
    } else if (e.key === "ArrowDown" && !pending) {
      e.preventDefault();
      if (histIdx === null) return;
      const i = histIdx + 1;
      if (i >= cmdHistory.length) {
        setHistIdx(null);
        setInput("");
      } else {
        setHistIdx(i);
        setInput(cmdHistory[i]);
      }
    } else if (e.key === "Tab" && !pending) {
      e.preventDefault();
      const options = complete(state, input);
      if (!options.length) return;
      const head = input.slice(0, input.length - (input.split(/\s+/).pop() ?? "").length);
      noteKey(options.length === 1 ? "Tab" : "Tab Tab");
      if (options.length === 1) {
        setInput(head + options[0] + (options[0].endsWith("/") ? "" : " "));
        return;
      }
      // extend to the longest common prefix, and show the choices
      let common = options[0];
      for (const o of options) while (!o.startsWith(common)) common = common.slice(0, -1);
      setInput(head + common);
      push([{ kind: "cmd", p: prompt(state), text: input }, { kind: "out", line: [{ t: options.map((o) => o.split("/").filter(Boolean).pop() + (o.endsWith("/") ? "/" : "")).join("  "), c: "dim" }] }]);
    }
  };

  const reset = () => {
    setStateRaw(fresh());
    setFgJob(null);
    setEditor(null);
    setSearch(null);
    setKeys([]);
    if (!onProgress) {
      everRef.current = [];
      setEver([]);
    }
    setEntries([]);
    setPending(null);
    setInput("");
    setCmdHistory([]);
    lastBatch.current = -1;
  };

  const p = prompt(state);

  return (
    <figure ref={root} className="not-prose my-6 space-y-3" aria-label={`${preset.title}: practice Ubuntu terminal`}>
      {preset.intro && <p className="text-sm text-secondary">{preset.intro}</p>}
      <div className="overflow-hidden rounded-[var(--radius-md)] border border-[#2b2d3a] bg-[#16171f] shadow-lg">
        <div className="flex items-center gap-2 border-b border-[#2b2d3a] bg-[#20212b] px-3 py-2">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          </span>
          <span className="flex-1 truncate text-center font-mono text-xs text-[#b8bccb]">
            {p.user}@{p.host}: {p.path}
          </span>
          <button type="button" onClick={reset} className="rounded px-2 py-0.5 text-xs text-[#b8bccb] hover:bg-[#2b2d3a] hover:text-white">
            ↺ Reset
          </button>
        </div>
        {editor && (
          <NanoEditor
            req={editor}
            height={height}
            onSave={(text) => {
              const r = saveFile(state, editor.path, text, editor.asRoot);
              if (!r.error) setState(r.state);
              return r.error;
            }}
            onExit={() => setEditor(null)}
          />
        )}
        <div
          hidden={!!editor}
          ref={screen}
          role="log"
          aria-live="polite"
          aria-label="Terminal output"
          onClick={() => !window.getSelection()?.toString() && field.current?.focus()}
          className="cursor-text overflow-y-auto px-3 py-2 font-mono text-[0.8rem] leading-relaxed text-[#e4e6ee]"
          style={{ height }}
        >
          {entries.length === 0 && <p className="text-[#8b8fa3]">Type a command and press Enter. Try one of the suggestions below.</p>}
          {entries.map((e) => (
            <div key={e.id} data-entry={e.id} className="min-h-[1.3em] whitespace-pre-wrap break-words">
              {e.kind === "cmd" ? (
                <>
                  <Prompt p={e.p} />
                  {e.text}
                </>
              ) : e.kind === "input" ? (
                e.text
              ) : (
                e.line.map((s, i) => (
                  <span key={i} className={s.c ? `${SEG_CLASS[s.c]} ${s.c === "err" ? "t-err" : ""}` : undefined}>
                    {s.t}
                  </span>
                ))
              )}
            </div>
          ))}
          <label className="flex items-center">
            <span className="sr-only">Command</span>
            {search ? (
              <span className="whitespace-pre text-[#b8bccb]">(reverse-i-search)`</span>
            ) : (
              !pending && !fgJob && <Prompt p={p} />
            )}
            <input
              ref={field}
              value={input}
              onChange={(e) => {
                if (fgJob) return;
                setInput(e.target.value);
                if (search) setSearch({ q: e.target.value, skip: 0 });
              }}
              onKeyDown={onKey}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-label={pending ? "Keyboard input; press Ctrl+D to finish" : search ? "Search the command history" : fgJob ? "Running job; press Ctrl+C or Ctrl+Z" : "Command"}
              className={`min-w-0 bg-transparent text-[#e4e6ee] caret-[#8ae234] outline-none ${search ? "w-28 flex-none" : "flex-1"}`}
            />
            {search && (
              <span className="min-w-0 flex-1 truncate whitespace-pre text-[#b8bccb]">
                &apos;: <span className="text-[#e4e6ee]">{searchMatch(search.q, search.skip) ?? ""}</span>
              </span>
            )}
          </label>
        </div>
        {fgJob && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2b2d3a] bg-[#20212b] px-3 py-1.5 text-xs text-[#b8bccb]" role="status">
            <span>
              <span className="lt-spin mr-1.5 inline-block">⏳</span>
              <span className="font-mono text-[#e4e6ee]">{fgJob.cmd}</span> is running in the foreground.
            </span>
            <span className="flex gap-1.5">
              <button type="button" onClick={() => stopForeground("INT")} className="rounded border border-[#ff8b8b] px-2 py-0.5 font-semibold text-[#ff8b8b] hover:bg-[#ff8b8b] hover:text-[#16171f]">
                Ctrl + C (stop)
              </button>
              <button type="button" onClick={() => stopForeground("TSTP")} className="rounded border border-[#febc2e] px-2 py-0.5 font-semibold text-[#febc2e] hover:bg-[#febc2e] hover:text-[#16171f]">
                Ctrl + Z (suspend)
              </button>
              <button type="button" onClick={() => stopForeground("DONE")} className="rounded border border-[#8b8fa3] px-2 py-0.5 hover:border-white hover:text-white">
                Let it finish
              </button>
            </span>
          </div>
        )}
        {pending && (
          <div className="flex items-center justify-between gap-2 border-t border-[#2b2d3a] bg-[#20212b] px-3 py-1.5 text-xs text-[#b8bccb]">
            <span>Typing into {pending.line}. Each Enter adds a line.</span>
            <button type="button" onClick={finishInput} className="rounded border border-[#8ae234] px-2 py-0.5 font-semibold text-[#8ae234] hover:bg-[#8ae234] hover:text-[#16171f]">
              Finish (Ctrl + D)
            </button>
          </div>
        )}
      </div>

      {preset.suggestions && (
        <div className="flex flex-wrap gap-1.5" aria-label="Suggested commands">
          {preset.suggestions.map((c, i) => (
            <button
              key={`${i}-${c}`}
              type="button"
              onClick={() => {
                setInput(c);
                field.current?.focus();
              }}
              className="min-h-8 rounded-full border border-card-border bg-card px-2.5 font-mono text-xs text-body hover:border-accent hover:text-accent"
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {preset.tasks && (
        <div className="space-y-2 rounded-[var(--radius-md)] border border-card-border bg-card p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-heading">{preset.title}</p>
            <p className="font-mono text-xs text-secondary">
              {doneCount}/{preset.tasks.length} done
            </p>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="lt-progress h-full origin-left scale-x-0 rounded-full bg-success" />
          </div>
          <ol className="space-y-1">
            {preset.tasks.map((t, i) => (
              <li key={i} data-task={i} className="rounded-[var(--radius-sm)] px-2 py-1.5 text-sm">
                <div className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className={`lt-tick mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      done[i] ? "border-success bg-success text-white" : "border-card-border text-secondary"
                    }`}
                  >
                    {done[i] ? "✓" : i + 1}
                  </span>
                  <span className={`flex-1 ${done[i] ? "text-secondary line-through decoration-success/60" : "text-body"}`}>
                    {t.text}
                    <span className="sr-only">{done[i] ? " (done)" : " (not done yet)"}</span>
                  </span>
                  <button type="button" onClick={() => setHints((h) => ({ ...h, [i]: !h[i] }))} className="shrink-0 text-xs font-medium text-accent hover:underline">
                    {hints[i] ? "Hide hint" : "Hint"}
                  </button>
                </div>
                {hints[i] && <p className="ml-7 mt-1 font-mono text-xs text-secondary">{t.hint}</p>}
              </li>
            ))}
          </ol>
          {doneCount === preset.tasks.length && <p className="text-sm font-semibold text-success">All done. Nicely worked.</p>}
        </div>
      )}
    </figure>
  );
}
