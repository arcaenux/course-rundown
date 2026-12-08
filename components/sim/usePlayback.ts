"use client";

import { useEffect, useRef } from "react";

/**
 * Runs `onTick` every `intervalMs` while `playing`, and pauses itself when the
 * tab is hidden so a simulation does not keep drawing in the background.
 */
export function usePlayback({
  playing,
  intervalMs,
  onTick,
}: {
  playing: boolean;
  intervalMs: number;
  onTick: () => void;
}) {
  const callback = useRef(onTick);
  useEffect(() => {
    callback.current = onTick;
  }, [onTick]);

  useEffect(() => {
    if (!playing) return;
    let timer = window.setInterval(() => callback.current(), intervalMs);
    const onVisibility = () => {
      window.clearInterval(timer);
      if (!document.hidden) timer = window.setInterval(() => callback.current(), intervalMs);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [playing, intervalMs]);
}
