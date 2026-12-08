"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "./gsap";
import { useInView } from "./useInView";

export type TimelineItem = { when: string; title: string; text: string; tag?: string };

/**
 * A vertical timeline that draws its spine and drops each milestone in as it
 * scrolls into view. Click a milestone to open its detail.
 * Usage: <Timeline title="…" items={[{ when: "1970", title: "Codd's relational model", text: "…" }]} />
 */
export default function Timeline({ title, items }: { title: string; items: TimelineItem[] }) {
  const root = useRef<HTMLOListElement>(null);
  const inView = useInView(root, 0.1);
  const [open, setOpen] = useState<number | null>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) return;
      if (!inView) {
        gsap.set(q(".tl-item"), { autoAlpha: 0, x: -16 });
        gsap.set(q(".tl-spine"), { scaleY: 0, transformOrigin: "top" });
        return;
      }
      gsap
        .timeline()
        .to(q(".tl-spine"), { scaleY: 1, duration: 0.3 + items.length * 0.12, ease: "none" })
        .to(q(".tl-item"), { autoAlpha: 1, x: 0, duration: 0.45, ease: "power2.out", stagger: 0.12 }, 0.1)
        .from(q(".tl-dot"), { scale: 0, duration: 0.35, ease: "back.out(3)", stagger: 0.12 }, 0.15);
    },
    { scope: root, dependencies: [inView] }
  );

  return (
    <figure className="not-prose my-6" role="group" aria-label={title}>
      <ol ref={root} className="relative space-y-2 pl-8">
        <span aria-hidden="true" className="tl-spine absolute bottom-2 left-[11px] top-2 w-0.5 rounded bg-gradient-to-b from-accent to-highlight" />
        {items.map((it, i) => {
          const isOpen = open === i;
          return (
            <li key={i} className="tl-item relative">
              <span
                aria-hidden="true"
                className={`tl-dot absolute -left-[27px] top-3 h-3.5 w-3.5 rounded-full border-2 border-card ${isOpen ? "bg-highlight" : "bg-accent"} shadow-[0_0_0_2px_var(--accent)]`}
              />
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : i)}
                className={`w-full rounded-[var(--radius-sm)] border px-3 py-2 text-left transition-colors ${isOpen ? "border-accent bg-accent-bg" : "border-card-border bg-card hover:border-accent"}`}
              >
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-mono text-xs font-bold text-accent">{it.when}</span>
                  <span className="text-sm font-semibold text-heading">{it.title}</span>
                  {it.tag && <span className="rounded-full bg-highlight-bg px-2 text-[0.68rem] font-medium text-heading">{it.tag}</span>}
                </span>
                {isOpen && <span className="mt-1 block text-sm leading-relaxed text-body">{it.text}</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-2 text-sm text-secondary">{title}. Click a milestone to read more.</figcaption>
    </figure>
  );
}
