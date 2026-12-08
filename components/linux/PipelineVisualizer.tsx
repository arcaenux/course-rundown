"use client";

import { useMemo, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { useInView } from "@/components/anim/useInView";
import StepControls from "@/components/anim/StepControls";
import { createShell, run } from "@/lib/linux/shell";

const PRESETS = [
  { label: "Most common fruit", line: "cat fruits.txt | sort | uniq -c | sort -rn | head -n 1" },
  { label: "Who was refused?", line: "grep 403 access.log | cut -d' ' -f1 | sort -u" },
  { label: "Students per programme", line: "cut -d, -f3 students.csv | tail -n +2 | sort | uniq -c" },
  { label: "Top 3 scores", line: "sort -t, -k4 -rn students.csv | head -n 3 | cut -d, -f2,4" },
  { label: "Count the .txt files", line: "ls *.txt | wc -l" },
  { label: "Save a sorted copy", line: "sort numbers.txt > sorted.txt" },
];

/** Splits a pipeline at | signs that are not inside quotes. */
function stages(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q: string | null = null;
  for (const ch of line) {
    if (q) {
      if (ch === q) q = null;
      cur += ch;
    } else if (ch === "'" || ch === '"') {
      q = ch;
      cur += ch;
    } else if (ch === "|") {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const plain = (lines: { t: string }[][]) => lines.map((l) => l.map((s) => s.t).join("")).join("\n");

/**
 * Shows a pipeline one stage at a time: each command's output becomes the next one's
 * input, and a pulse carries the data along. Every result is computed by the practice
 * shell, so you can edit the pipeline and see real output.
 */
export default function PipelineVisualizer() {
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root);
  const [line, setLine] = useState(PRESETS[0].line);
  const [draft, setDraft] = useState(PRESETS[0].line);
  const [step, setStep] = useState(0);

  const base = useMemo(() => createShell({ cwd: "/home/student/data" }), []);
  const parts = useMemo(() => stages(line), [line]);
  const outputs = useMemo(
    () =>
      parts.map((_, i) => {
        const prefix = parts.slice(0, i + 1).join(" | ");
        const r = run(base, prefix);
        const redirect = /\s(>>?)\s*(\S+)\s*$/.exec(parts[i]);
        let text = plain(r.lines);
        if (redirect && i === parts.length - 1) {
          const file = run(r.state, `cat ${redirect[2]}`);
          text = `(nothing on screen: output went into ${redirect[2]})\n\n${redirect[2]} now contains:\n${plain(file.lines)}`;
        }
        return text;
      }),
    [parts, base]
  );

  useGSAP(
    () => {
      if (!inView || prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.from(q(".pv-stage"), { autoAlpha: 0, y: 14, duration: 0.4, stagger: 0.08, ease: "power2.out" });
    },
    { scope: root, dependencies: [inView, line] }
  );
  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const cards = q(".pv-stage");
      cards.forEach((c, i) => {
        gsap.to(c, { opacity: i <= step ? 1 : 0.35, duration: 0.3 });
      });
      if (prefersReducedMotion()) return;
      const pipe = q(`.pv-pipe[data-i="${step - 1}"] .pv-dot`);
      if (pipe.length) gsap.fromTo(pipe, { left: "0%", autoAlpha: 1 }, { left: "100%", autoAlpha: 0, duration: 0.6, ease: "power1.inOut" });
      gsap.fromTo(q(`.pv-out[data-i="${step}"]`), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.4, delay: 0.25 });
    },
    { scope: root, dependencies: [step, line] }
  );

  const pick = (l: string) => {
    setLine(l);
    setDraft(l);
    setStep(0);
  };

  return (
    <figure ref={root} className="not-prose my-6 space-y-3 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5" aria-label="Pipeline visualiser">
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button key={p.label} type="button" onClick={() => pick(p.line)} aria-pressed={line === p.line} className={`min-h-8 rounded-full border px-2.5 text-xs font-medium ${line === p.line ? "border-accent bg-accent text-white" : "border-card-border bg-card text-body hover:border-accent"}`}>
            {p.label}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) pick(draft.trim());
        }}
      >
        <label htmlFor="pv-line" className="sr-only">
          Pipeline
        </label>
        <input
          id="pv-line"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          spellCheck={false}
          className="min-h-9 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-[#2b2d3a] bg-[#16171f] px-3 font-mono text-sm text-[#e4e6ee] focus:border-accent focus:outline-none"
        />
        <button type="submit" className="min-h-9 rounded-[var(--radius-sm)] bg-accent px-3 text-sm font-semibold text-white">
          Show
        </button>
      </form>
      <p className="text-xs text-secondary">Files available: students.csv, fruits.txt, numbers.txt, access.log and a few reports, in ~/data.</p>

      <ol className="space-y-0">
        {parts.map((p, i) => (
          <li key={`${line}-${i}`}>
            {i > 0 && (
              <div className="pv-pipe relative mx-auto my-1 h-6 w-1 rounded bg-card-border" data-i={i - 1} aria-hidden="true">
                <span className="pv-dot absolute -left-1 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-highlight opacity-0" style={{ left: 0 }} />
                <span className="absolute left-3 top-0 font-mono text-xs font-bold text-accent">|</span>
              </div>
            )}
            <div className="pv-stage rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
              <button type="button" onClick={() => setStep(i)} className="w-full text-left">
                <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">{i + 1}</span>
                <code className="font-mono text-sm font-semibold text-heading">{p}</code>
              </button>
              {i <= step && (
                <pre className="pv-out mt-2 max-h-40 overflow-auto rounded bg-[#16171f] p-2 font-mono text-xs leading-relaxed text-[#e4e6ee]" data-i={i}>
                  {outputs[i] || "(no output)"}
                </pre>
              )}
            </div>
          </li>
        ))}
      </ol>
      <StepControls step={step} total={parts.length} onStep={setStep} onReplay={() => setStep(0)} label="Pipeline stages" />
    </figure>
  );
}
