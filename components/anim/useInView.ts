"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Becomes true (and stays true) the first time the element is at least
 * `threshold` visible. Animated diagrams wait for it so they play when the
 * reader actually reaches them, not while they are far down the page.
 */
export function useInView(ref: RefObject<Element | null>, threshold = 0.25) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold, seen]);
  return seen;
}
