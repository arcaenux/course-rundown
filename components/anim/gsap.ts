"use client";

/**
 * One place that registers the GSAP plugins the site uses, so every animated
 * component imports `gsap` from here and never registers twice.
 *
 * GSAP and all its plugins are free (including DrawSVG and MotionPath).
 */
import { gsap } from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, DrawSVGPlugin, MotionPathPlugin, ScrollTrigger);
}

export { gsap, useGSAP, ScrollTrigger };

/** True when the reader asked the OS for less motion. Read at animation time. */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
