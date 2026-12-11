"use client";

import { useState } from "react";
import SimFrame from "@/components/sim/SimFrame";

const GOOD = `public class Hello {
  public static void main(String[] args) {
    System.out.println("Hello, Java!");
  }
}`;
const BAD = `public class Hello {
  public static void main(String[] args) {
    System.out.println("Hello, Java!")
  }
}`;

const SYSTEMS = ["Windows", "macOS", "Linux"];

const Cmd = ({ children }: { children: string }) => (
  <p className="font-mono text-xs text-heading">
    <span className="select-none text-secondary">$ </span>
    {children}
  </p>
);

/**
 * Compile, then run. javac turns Hello.java into Hello.class (bytecode) only if there are no compile
 * errors; java then hands that one Hello.class to whichever JVM the computer has, so the same file
 * runs everywhere.
 */
export default function CompileRunDiagram() {
  const [mistake, setMistake] = useState(false);
  const card = "rounded-[var(--radius-sm)] border bg-card p-2.5";
  const step = "text-xs font-bold uppercase tracking-wide text-accent";

  return (
    <SimFrame
      title="How a Java program runs"
      intro="Two steps: compile once with javac, then run the bytecode with java on any computer that has a JVM. Try it with a missing semicolon."
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Source code">
          {[false, true].map((m) => (
            <button
              key={String(m)}
              type="button"
              aria-pressed={mistake === m}
              onClick={() => setMistake(m)}
              className={`min-h-9 rounded-[var(--radius-sm)] border px-3 text-sm font-medium transition-colors ${
                mistake === m ? "border-accent bg-accent text-white" : "border-card-border bg-card text-heading hover:border-accent"
              }`}
            >
              {m ? "Code with a mistake" : "Correct code"}
            </button>
          ))}
        </div>

        <div className={`${card} border-card-border`}>
          <p className="mb-1 font-mono text-xs font-semibold text-heading">Hello.java · source code you write</p>
          <pre className="overflow-x-auto rounded bg-[var(--code-bg)] p-2 text-xs leading-relaxed text-[var(--code-text)]">{mistake ? BAD : GOOD}</pre>
        </div>

        <div className={`${card} border-card-border`}>
          <p className={step}>Step 1 · compile</p>
          <Cmd>javac Hello.java</Cmd>
          {mistake ? (
            <p className="mt-1.5 rounded bg-error-bg px-2 py-1 font-mono text-xs text-error" aria-live="polite">
              Hello.java:3: error: &apos;;&apos; expected
              <br />
              1 error · no Hello.class was made
            </p>
          ) : (
            <p className="mt-1.5 text-sm text-body" aria-live="polite">
              No errors, so javac writes <code className="font-semibold text-heading">Hello.class</code>: bytecode, the machine code of the JVM.
            </p>
          )}
        </div>

        <div className={`${card} ${mistake ? "border-dashed border-card-border opacity-50" : "border-card-border"}`} aria-disabled={mistake}>
          <p className={step}>Step 2 · run</p>
          <Cmd>java Hello</Cmd>
          <p className="mb-2 mt-1.5 text-sm text-body">
            {mistake ? "Nothing to run: there is no Hello.class." : "The same Hello.class goes to whichever JVM this computer has. No recompiling."}
          </p>
          <ul className="grid gap-2 sm:grid-cols-3">
            {SYSTEMS.map((os) => (
              <li key={os} className="rounded border border-card-border bg-muted/60 px-2 py-1.5">
                <p className="text-xs font-semibold text-heading">JVM on {os}</p>
                <p className="font-mono text-xs text-body">{mistake ? "—" : "Hello, Java!"}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SimFrame>
  );
}
