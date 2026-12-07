"use client";

import { useEffect, useState } from "react";

/** Thin bar under the header showing how far through the lesson the reader has scrolled. */
export default function ReadingProgress({ targetId }: { targetId: string }) {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = target.getBoundingClientRect();
        const total = rect.height - window.innerHeight;
        const read = total <= 0 ? 1 : Math.min(1, Math.max(0, -rect.top / total));
        setPercent(Math.round(read * 100));
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [targetId]);

  return (
    <div
      className="fixed left-[var(--rail-width)] right-0 top-[var(--header-height)] z-30 h-0.5 bg-transparent"
      role="progressbar"
      aria-label="Reading progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div className="h-full bg-accent transition-[width] duration-150" style={{ width: `${percent}%` }} />
    </div>
  );
}
