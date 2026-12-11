"use client";

import { useState } from "react";
import SimFrame from "@/components/sim/SimFrame";

type Kind = "root" | "error" | "checked" | "unchecked";
type Node = { name: string; kind: Kind; note: string; children?: Node[] };

const TREE: Node = {
  name: "Throwable",
  kind: "root",
  note: "the top class: anything that can be thrown",
  children: [
    { name: "Error", kind: "error", note: "serious JVM problems: don't catch" },
    {
      name: "Exception",
      kind: "checked",
      note: "problems a program can recover from",
      children: [
        { name: "IOException", kind: "checked", note: "input/output failed", children: [{ name: "FileNotFoundException", kind: "checked", note: "the file isn't there" }] },
        {
          name: "RuntimeException",
          kind: "unchecked",
          note: "usually a bug in the code",
          children: [
            { name: "ArithmeticException", kind: "unchecked", note: "integer division by zero" },
            { name: "ArrayIndexOutOfBoundsException", kind: "unchecked", note: "index outside the array" },
            { name: "NullPointerException", kind: "unchecked", note: "using a null reference" },
            { name: "InputMismatchException", kind: "unchecked", note: "Scanner got the wrong type" },
          ],
        },
      ],
    },
  ],
};

const TAG: Record<Kind, { label: string; cls: string } | null> = {
  root: null,
  error: { label: "Error", cls: "bg-error-bg text-error" },
  checked: { label: "checked", cls: "bg-warning-bg text-warning" },
  unchecked: { label: "unchecked", cls: "bg-muted text-secondary" },
};

/** The names from the root down to `name`, or null if it is not in the tree. */
function pathTo(node: Node, name: string): string[] | null {
  if (node.name === name) return [node.name];
  for (const c of node.children ?? []) {
    const p = pathTo(c, name);
    if (p) return [node.name, ...p];
  }
  return null;
}

const article = (word: string) => (/^[AEIOU]/.test(word) ? "an" : "a");
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/**
 * The Throwable hierarchy as an indented class tree. Picking a class lights the classes above it: a
 * `catch` for any of them catches it, because a subclass object "is an" object of every superclass.
 */
export default function ThrowableTree() {
  const [picked, setPicked] = useState("NullPointerException");
  const path = pathTo(TREE, picked) ?? [];
  const catchers = [...path].reverse();
  const isError = path.includes("Error");

  const render = (n: Node) => {
    const onPath = path.includes(n.name);
    const isPicked = n.name === picked;
    const tag = TAG[n.kind];
    return (
      <li key={n.name}>
        <button
          type="button"
          aria-pressed={isPicked}
          onClick={() => setPicked(n.name)}
          className={`flex w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 rounded-[var(--radius-sm)] border px-2 py-1.5 text-left transition-colors ${
            isPicked ? "border-accent bg-accent-bg" : onPath ? "border-accent/60 bg-card" : "border-transparent hover:border-card-border hover:bg-card"
          }`}
        >
          <code className={`break-all text-sm font-semibold ${onPath ? "text-accent" : "text-heading"}`}>{n.name}</code>
          {tag && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tag.cls}`}>{tag.label}</span>}
          <span className="text-xs text-secondary">{n.note}</span>
        </button>
        {n.children && (
          <ul className="ml-3 space-y-0.5 border-l-2 border-card-border pl-2 sm:ml-4 sm:pl-3">{n.children.map((c) => render(c))}</ul>
        )}
      </li>
    );
  };

  return (
    <SimFrame
      title="The Throwable family tree"
      intro="Each class extends the one above it. Pick an exception to see which catch blocks would catch it."
    >
      <div className="space-y-3">
        <ul className="space-y-0.5 rounded-[var(--radius-sm)] border border-card-border bg-muted/40 p-2">{render(TREE)}</ul>
        <div aria-live="polite" className="space-y-2 rounded-[var(--radius-sm)] bg-card px-3 py-2 text-sm text-body">
          <p>
            A <code className="font-semibold text-heading">{picked}</code> is caught by any of:
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {catchers.map((c) => (
              <li key={c}>
                <code className="rounded border border-accent/60 bg-accent-bg px-1.5 py-0.5 text-xs text-heading">catch ({c} e)</code>
              </li>
            ))}
          </ul>
          <p className="text-secondary">
            {isError
              ? "Errors are usually not caught at all: the program can't recover from them."
              : picked === "Throwable"
                ? "Catching Throwable also catches Errors, which is almost never what you want."
                : `Because ${article(picked)} ${picked} is ${list(catchers.slice(1).map((c) => `${article(c)} ${c}`))}, all of those catches match it. A catch for a class on another branch, such as ${
                    path.includes("IOException") ? "RuntimeException" : "IOException"
                  }, does not.`}
          </p>
        </div>
      </div>
    </SimFrame>
  );
}
