"use client";

import { useMemo, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";

const FILES = ["chap01", "chap02", "chap04", "chap1", "data.csv", "file1.txt", "file2.txt", "file3.txt", "file10.txt", "fileA.txt", "notes.md", "report.txt", "Report.txt", "script.sh", ".hidden"];
const PRESETS = ["*.txt", "file?.txt", "file[1-3].txt", "chap0[124]", "chap[124]", "*1*", "[!f]*", ".*"];

function toRegex(pat: string): RegExp | null {
  let re = "";
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i];
    if (c === "*") re += ".*";
    else if (c === "?") re += ".";
    else if (c === "[") {
      const k = pat.indexOf("]", i + 1);
      if (k < 0) return null;
      let cls = pat.slice(i + 1, k);
      if (cls.startsWith("!")) cls = "^" + cls.slice(1);
      re += `[${cls}]`;
      i = k;
    } else re += c.replace(/[.+^${}()|\\]/g, "\\$&");
  }
  try {
    return new RegExp(`^${re}$`);
  } catch {
    return null;
  }
}

function explain(pat: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i];
    if (c === "*") out.push("* — any run of characters (even none)");
    else if (c === "?") out.push("? — exactly one character");
    else if (c === "[") {
      const k = pat.indexOf("]", i + 1);
      const cls = pat.slice(i + 1, k);
      out.push(`[${cls}] — one character ${cls.startsWith("!") ? "not " : ""}from ${cls.replace(/^!/, "").replace(/(\w)-(\w)/g, "$1 to $2")}`);
      i = k;
    }
  }
  return out;
}

/**
 * Type a wildcard pattern and see which file names it matches, as `ls PATTERN` would.
 * Names starting with a dot are only matched by patterns that start with a dot.
 */
export default function GlobTester() {
  const [pat, setPat] = useState("*.txt");
  const root = useRef<HTMLElement>(null);
  const re = useMemo(() => toRegex(pat), [pat]);
  const matches = useMemo(() => new Set(re ? FILES.filter((f) => (!f.startsWith(".") || pat.startsWith(".")) && re.test(f)) : []), [re, pat]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".gt-hit"), { scale: 0.85 }, { scale: 1, duration: 0.35, stagger: 0.03, ease: "back.out(3)" });
    },
    { scope: root, dependencies: [pat] }
  );

  const shown = matches.size ? [...matches].sort().join("  ") : `ls: cannot access '${pat}': No such file or directory`;

  return (
    <figure ref={root} className="not-prose my-6 space-y-3 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5" aria-label="Wildcard tester">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="gt-pat" className="font-mono text-sm font-semibold text-heading">
          ls
        </label>
        <input
          id="gt-pat"
          value={pat}
          onChange={(e) => setPat(e.target.value)}
          spellCheck={false}
          className="min-h-9 w-48 rounded-[var(--radius-sm)] border border-card-border bg-card px-3 font-mono text-sm text-heading focus:border-accent focus:outline-none"
        />
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => setPat(p)} className="min-h-8 rounded-full border border-card-border bg-card px-2.5 font-mono text-xs text-body hover:border-accent hover:text-accent">
              {p}
            </button>
          ))}
        </div>
      </div>
      <ul className="flex flex-wrap gap-2" aria-label="Files in the directory">
        {FILES.map((f) => {
          const hit = matches.has(f);
          return (
            <li
              key={f}
              className={`rounded-[var(--radius-sm)] border px-2.5 py-1 font-mono text-sm transition-colors ${hit ? "gt-hit border-success bg-success-bg font-semibold text-success" : "border-card-border bg-card text-secondary"}`}
            >
              {f}
              <span className="sr-only">{hit ? " (matches)" : ""}</span>
            </li>
          );
        })}
      </ul>
      <pre className="overflow-x-auto rounded-[var(--radius-sm)] bg-[#16171f] p-3 font-mono text-xs text-[#e4e6ee]" aria-live="polite">
        <span className="font-bold text-[#8ae234]">student@ubuntu-lab</span>:<span className="font-bold text-[#6cb4ff]">~/files</span>$ ls {pat}
        {"\n"}
        <span className={matches.size ? "" : "text-[#ff8b8b]"}>{shown}</span>
      </pre>
      {explain(pat).length > 0 && (
        <ul className="list-disc space-y-0.5 pl-5 text-sm text-body">
          {explain(pat).map((e, i) => (
            <li key={i} className="font-mono text-xs">
              {e}
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
