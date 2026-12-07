"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Becomes true (and stays true) once the element is within `margin` of the viewport.
 * Heavy visuals use it to download their library only when the reader gets close,
 * so a lesson's first paint isn't slowed by charts far down the page.
 */
export function useNearViewport(ref: RefObject<Element | null>, margin = "400px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: margin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, margin, near]);
  return near;
}
