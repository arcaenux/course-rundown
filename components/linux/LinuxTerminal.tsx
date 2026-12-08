"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { LABS } from "@/lib/linux/labs";
import { complete, createShell, prompt, run, type OutLine, type Seg, type ShellState } from "@/lib/linux/shell";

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
 * Keys: Enter runs, ↑/↓ walk the history, Tab completes, Ctrl+L clears, Ctrl+C cancels,
 * and Ctrl+D finishes keyboard input for commands like `cat > notes.txt`.
 */
export default function LinuxTerminal({ lab = "free", height = 340 }: { lab?: keyof typeof LABS | string; height?: number }) {
  const preset = LABS[lab] ?? LABS.free;
  const fresh = useMemo(() => () => createShell({ user: preset.user, cwd: preset.cwd, setup: preset.setup }), [preset]);
  const [state, setState] = useState<ShellState>(fresh);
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
  const lastBatch = useRef<number>(-1);

  const done = useMemo(() => (preset.tasks ?? []).map((t) => t.check(state)), [preset, state]);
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
  };

  const submit = () => {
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
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "d" && e.ctrlKey) {
      e.preventDefault();
      finishInput();
    } else if (e.key === "c" && e.ctrlKey && !window.getSelection()?.toString()) {
      e.preventDefault();
      if (pending) setPending(null);
      push([{ kind: "cmd", p: prompt(state), text: input + "^C" }]);
      setInput("");
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
    } else if (e.key === "ArrowUp" && !pending) {
      e.preventDefault();
      if (!cmdHistory.length) return;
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
    setState(fresh());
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
        <div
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
            {!pending && <Prompt p={p} />}
            <input
              ref={field}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-label={pending ? "Keyboard input; press Ctrl+D to finish" : "Command"}
              className="min-w-0 flex-1 bg-transparent text-[#e4e6ee] caret-[#8ae234] outline-none"
            />
          </label>
        </div>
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
