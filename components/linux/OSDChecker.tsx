"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";

export const OSD_PRINCIPLES = [
  { n: 1, name: "Free redistribution", text: "Anyone may give away or sell copies; the licence may not demand a royalty or fee for that." },
  { n: 2, name: "Source code", text: "The source must be included, or easy to get for no more than a reasonable reproduction cost (ideally a free download), in the form a programmer would edit." },
  { n: 3, name: "Derived works", text: "Modifications and derived works must be allowed, and may be shared under the same terms." },
  { n: 4, name: "Integrity of the author's source code", text: "A licence may ask that changes be shipped as patches, or that modified versions use a different name or version number." },
  { n: 5, name: "No discrimination against persons or groups", text: "Nobody may be excluded." },
  { n: 6, name: "No discrimination against fields of endeavour", text: "No restriction on what the program is used for, e.g. business or research." },
  { n: 7, name: "Distribution of licence", text: "The rights pass to everyone who receives the program, without them signing an extra licence or NDA." },
  { n: 8, name: "Licence must not be specific to a product", text: "The rights may not depend on the program being part of one particular distribution." },
  { n: 9, name: "Licence must not restrict other software", text: "It may not put conditions on other programs distributed alongside it." },
  { n: 10, name: "Licence must be technology-neutral", text: "No clause may depend on one technology or interface, e.g. 'click to accept'." },
];

const CASES = [
  { clause: "You may redistribute this program, but you must pay us 1 cedi for every copy you sell.", breaks: 1, why: "A royalty on redistribution breaks free redistribution (1)." },
  { clause: "Free for students and teachers only. Companies may not use it.", breaks: 5, why: "It excludes a group of people: no discrimination against persons or groups (5). (It could also be read as a field-of-endeavour restriction.)" },
  { clause: "You may use and change this software for anything except military purposes.", breaks: 6, why: "Restricting a field of use breaks principle 6, however well-meant." },
  { clause: "You may read the source code, but you may not modify it or publish changed versions.", breaks: 3, why: "Visible source is not enough: derived works must be allowed (3). This is 'source-available', not open source." },
  { clause: "Modified versions must be distributed as the original source plus separate patch files.", breaks: 0, why: "Allowed: principle 4 lets a licence protect the integrity of the author's code this way." },
  { clause: "Source code is available on request by post, for a fee of 2,000 cedis.", breaks: 2, why: "The source must cost no more than reasonable reproduction (2)." },
  { clause: "These rights apply only while the program is shipped as part of AcmeLinux.", breaks: 8, why: "The rights may not be tied to one product or distribution (8)." },
  { clause: "If you put this program on a disk, every other program on that disk must also be open source.", breaks: 9, why: "It restricts other software distributed alongside it (9)." },
  { clause: "Each person who receives a copy must first sign our separate non-disclosure agreement.", breaks: 7, why: "Rights must pass on without an additional licence or agreement (7)." },
  { clause: "You accept this licence by clicking 'I agree' in the installer's dialog box.", breaks: 10, why: "A clause tied to one interface (a click-through dialog) is not technology-neutral (10): the program may be distributed in ways with no dialog." },
  { clause: "Anyone may copy, change and sell this program, provided the copyright notice is kept.", breaks: 0, why: "Allowed: this is essentially the MIT licence." },
];

/**
 * A licence clause appears: does it keep the Open Source Definition, or break one of its
 * ten principles? Pick an answer, read why, and move on.
 */
export default function OSDChecker() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, seen: 0 });
  const root = useRef<HTMLElement>(null);
  const c = CASES[i];

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".osd-card"), { autoAlpha: 0, rotateX: -20, y: 10 }, { autoAlpha: 1, rotateX: 0, y: 0, duration: 0.45, ease: "power2.out" });
    },
    { scope: root, dependencies: [i] }
  );
  useGSAP(
    () => {
      if (pick === null || prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      if (pick === c.breaks) gsap.fromTo(q(".osd-verdict"), { scale: 0.8 }, { scale: 1, duration: 0.4, ease: "back.out(3)" });
      else gsap.fromTo(q(".osd-verdict"), { x: -8 }, { x: 0, duration: 0.4, ease: "elastic.out(1, 0.3)" });
    },
    { scope: root, dependencies: [pick] }
  );

  const choose = (n: number) => {
    if (pick !== null) return;
    setPick(n);
    setScore((s) => ({ right: s.right + (n === c.breaks ? 1 : 0), seen: s.seen + 1 }));
  };
  const next = () => {
    setPick(null);
    setI((x) => (x + 1) % CASES.length);
  };

  return (
    <figure ref={root} className="not-prose my-6 space-y-3 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5" aria-label="Open Source Definition licence checker" style={{ perspective: 800 }}>
      <div className="flex items-center justify-between text-sm">
        <p className="font-semibold text-heading">Does this clause pass the Open Source Definition?</p>
        <p className="font-mono text-xs text-secondary">
          {i + 1}/{CASES.length} · score {score.right}/{score.seen}
        </p>
      </div>
      <blockquote className="osd-card rounded-[var(--radius-sm)] border-l-4 border-accent bg-card px-4 py-3 text-base italic text-heading">“{c.clause}”</blockquote>
      <div className="grid gap-1.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => choose(0)}
          className={`rounded-[var(--radius-sm)] border px-3 py-2 text-left text-sm font-semibold sm:col-span-2 ${
            pick === null ? "border-card-border bg-card hover:border-accent" : c.breaks === 0 ? "border-success bg-success-bg text-success" : pick === 0 ? "border-error bg-error-bg text-error" : "border-card-border bg-card opacity-60"
          }`}
        >
          ✓ Allowed: it keeps all ten principles
        </button>
        {OSD_PRINCIPLES.map((p) => {
          const state = pick === null ? "" : p.n === c.breaks ? "right" : pick === p.n ? "wrong" : "dim";
          return (
            <button
              key={p.n}
              type="button"
              onClick={() => choose(p.n)}
              className={`rounded-[var(--radius-sm)] border px-3 py-1.5 text-left text-sm ${
                state === "right" ? "border-success bg-success-bg text-success" : state === "wrong" ? "border-error bg-error-bg text-error" : state === "dim" ? "border-card-border bg-card opacity-60" : "border-card-border bg-card text-body hover:border-accent"
              }`}
            >
              <span className="mr-1 font-mono font-bold">{p.n}.</span> Breaks: {p.name}
            </button>
          );
        })}
      </div>
      {pick !== null && (
        <div className="osd-verdict flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-card-border bg-card px-3 py-2">
          <p className="text-sm text-body">
            <strong className={pick === c.breaks ? "text-success" : "text-error"}>{pick === c.breaks ? "Correct." : "Not quite."}</strong> {c.why}
          </p>
          <button type="button" onClick={next} className="min-h-8 rounded-[var(--radius-sm)] bg-accent px-3 text-sm font-semibold text-white">
            Next clause →
          </button>
        </div>
      )}
    </figure>
  );
}
