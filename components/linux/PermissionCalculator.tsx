"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { applyChmod, octal, permString, S_ISGID, S_ISUID, S_ISVTX } from "@/lib/linux/shell";

const CLASSES = [
  { key: "u", label: "Owner (u)", shift: 6, who: "the owner" },
  { key: "g", label: "Group (g)", shift: 3, who: "members of the group" },
  { key: "o", label: "Others (o)", shift: 0, who: "everyone else" },
] as const;
const BITS = [
  { ch: "r", value: 4, name: "read" },
  { ch: "w", value: 2, name: "write" },
  { ch: "x", value: 1, name: "execute" },
] as const;
const SPECIAL = [
  { bit: S_ISUID, label: "SUID", value: 4, text: "runs with the owner's identity" },
  { bit: S_ISGID, label: "SGID", value: 2, text: "runs with the group's identity / new items inherit the group" },
  { bit: S_ISVTX, label: "Sticky", value: 1, text: "only an item's owner (or the directory owner, or root) may delete it" },
] as const;

const PRESETS = ["644", "600", "755", "754", "700", "640", "2770", "1777", "4755"];

function symbolic(mode: number): string {
  return CLASSES.map((c) => {
    const bits = (mode >> c.shift) & 7;
    let s = BITS.filter((b) => bits & b.value).map((b) => b.ch).join("");
    if (c.key === "u" && mode & S_ISUID) s += "s";
    if (c.key === "g" && mode & S_ISGID) s += "s";
    if (c.key === "o" && mode & S_ISVTX) s += "t";
    return `${c.key}=${s}`;
  }).join(",");
}

function abilities(bits: number, isDir: boolean): string[] {
  const out: string[] = [];
  if (isDir) {
    if (bits & 4) out.push("list the names inside");
    if (bits & 1) out.push("enter it (cd) and reach files inside");
    if (bits & 2 && bits & 1) out.push("create, rename and delete entries");
    if (bits & 2 && !(bits & 1)) out.push("nothing useful with w alone: writing entries also needs x");
    if (bits & 4 && !(bits & 1)) out.push("(see names, but not open or stat the files: no x)");
  } else {
    if (bits & 4) out.push("read the contents");
    if (bits & 2) out.push("change the contents");
    if (bits & 1) out.push("run it as a program or script");
  }
  return out.length ? out : ["nothing"];
}

/**
 * Click the r / w / x boxes (and the special bits) and watch the octal mode, the
 * ls -l string and the chmod commands update together. Or type a mode: 750, 2770,
 * rwxr-x---, or a symbolic change like g+w,o-r.
 */
export default function PermissionCalculator({ start = "754" }: { start?: string }) {
  const [mode, setMode] = useState(() => parseInt(start, 8));
  const [isDir, setIsDir] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".pc-digit"), { y: -10, autoAlpha: 0.2 }, { y: 0, autoAlpha: 1, duration: 0.35, stagger: 0.05, ease: "back.out(2)" });
      gsap.fromTo(q(".pc-ls span"), { color: "var(--accent)" }, { color: "var(--heading)", duration: 0.8, stagger: 0.02 });
    },
    { scope: root, dependencies: [mode, isDir] }
  );

  const toggle = (bit: number) => setMode((m) => m ^ bit);
  const hasSpecial = (mode & 0o7000) !== 0;
  const oct = octal(mode, hasSpecial ? 4 : 3);
  const ls = (isDir ? "d" : "-") + permString(mode);

  const applyText = () => {
    const t = text.trim();
    setError("");
    if (/^[0-7]{3,4}$/.test(t)) return setMode(parseInt(t, 8));
    const m = /^[d-]?([r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-])$/.exec(t);
    if (m) {
      let v = 0;
      [...m[1]].forEach((c, i) => {
        const pos = 8 - i;
        if (c !== "-" && c !== "S" && c !== "T") v |= 1 << pos;
        if (c === "s" || c === "S") v |= i === 2 ? S_ISUID : S_ISGID;
        if (c === "t" || c === "T") v |= S_ISVTX;
      });
      if (t.startsWith("d")) setIsDir(true);
      return setMode(v);
    }
    const next = applyChmod(mode, t, isDir);
    if (next === null) setError(`"${t}" isn't a mode. Try 640, rwxr-x---, or u+x,g-w.`);
    else setMode(next);
  };

  return (
    <figure ref={root} className="not-prose my-6 space-y-4 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5" aria-label="Permission calculator">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-heading">Permission calculator</p>
        <div className="flex gap-1 rounded-full border border-card-border bg-card p-0.5 text-xs font-medium" role="group" aria-label="Item type">
          {[false, true].map((d) => (
            <button key={String(d)} type="button" aria-pressed={isDir === d} onClick={() => setIsDir(d)} className={`rounded-full px-3 py-1 ${isDir === d ? "bg-accent text-white" : "text-body"}`}>
              {d ? "Directory" : "File"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {CLASSES.map((c) => {
          const bits = (mode >> c.shift) & 7;
          return (
            <div key={c.key} className="rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-heading">{c.label}</span>
                <span className="pc-digit font-mono text-2xl font-bold text-accent">{bits}</span>
              </div>
              <div className="flex gap-1.5">
                {BITS.map((b) => {
                  const on = !!(bits & b.value);
                  return (
                    <button
                      key={b.ch}
                      type="button"
                      aria-pressed={on}
                      aria-label={`${c.label}: ${b.name}`}
                      onClick={() => toggle(b.value << c.shift)}
                      className={`flex-1 rounded-[var(--radius-sm)] border py-2 font-mono text-sm font-bold transition-colors ${
                        on ? "border-accent bg-accent text-white" : "border-card-border bg-muted text-secondary hover:border-accent"
                      }`}
                    >
                      {b.ch}
                      <span className="block text-[0.65rem] font-medium opacity-80">{b.value}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-secondary">
                {c.who} can: {abilities(bits, isDir).join("; ")}.
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Special permission bits">
        {SPECIAL.map((s) => {
          const on = !!(mode & s.bit);
          return (
            <button
              key={s.label}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(s.bit)}
              title={s.text}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${on ? "border-warning bg-warning-bg text-warning" : "border-card-border bg-card text-secondary hover:border-accent"}`}
            >
              {s.label} ({s.value}000)
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Octal</p>
          <p className="font-mono text-3xl font-bold text-heading" aria-live="polite">
            {[...oct].map((d, i) => (
              <span key={i} className="pc-digit inline-block">
                {d}
              </span>
            ))}
          </p>
          <p className="mt-1 font-mono text-xs text-secondary">chmod {oct} {isDir ? "shared_dir" : "file.txt"}</p>
        </div>
        <div className="rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-secondary">ls -l shows</p>
          <p className="pc-ls font-mono text-3xl font-bold tracking-wider text-heading">
            {[...ls].map((ch, i) => (
              <span key={i} className={i === 0 ? "text-secondary" : ""}>
                {ch}
              </span>
            ))}
          </p>
          <p className="mt-1 font-mono text-xs text-secondary">chmod {symbolic(mode)} {isDir ? "shared_dir" : "file.txt"}</p>
        </div>
      </div>

      {hasSpecial && (
        <ul className="space-y-1 text-xs text-body">
          {SPECIAL.filter((s) => mode & s.bit).map((s) => (
            <li key={s.label}>
              <strong>{s.label}</strong>: {s.text}. A capital {s.label === "Sticky" ? "T" : "S"} means the bit is set but the execute bit under it is not.
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => setMode(parseInt(p, 8))} className="min-h-8 rounded-full border border-card-border bg-card px-2.5 font-mono text-xs text-body hover:border-accent hover:text-accent">
              {p}
            </button>
          ))}
        </div>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            applyText();
          }}
        >
          <label className="sr-only" htmlFor="pc-input">
            Type a mode
          </label>
          <input
            id="pc-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="750, rwxr-x---, or g+w,o-r"
            className="min-h-9 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-card-border bg-card px-3 font-mono text-sm text-heading focus:border-accent focus:outline-none"
          />
          <button type="submit" className="min-h-9 rounded-[var(--radius-sm)] bg-accent px-3 text-sm font-semibold text-white hover:opacity-90">
            Apply
          </button>
        </form>
        {error && <p className="text-sm text-error">{error}</p>}
      </div>
    </figure>
  );
}
