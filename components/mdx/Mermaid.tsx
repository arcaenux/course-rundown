"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTheme } from "./useTheme";
import { useNearViewport } from "./useNearViewport";

/**
 * A diagram written as Mermaid text, e.g.
 *   <Mermaid caption="How a p–n junction reaches equilibrium" chart={`flowchart LR
 *     A[Diffusion] --> B[Space charge] --> C[Drift] --> D[Equilibrium]`} />
 * Mermaid (~1 MB) is downloaded only when a lesson actually shows a diagram.
 * The source text doubles as the screen-reader description unless `description` is given.
 */
export default function Mermaid({ chart, caption, description }: { chart: string; caption: string; description?: string }) {
  const theme = useTheme();
  const id = useId().replace(/:/g, "");
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    import("mermaid")
      .then(async ({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          theme: theme === "dark" ? "dark" : "default",
          securityLevel: "strict",
          fontFamily: "var(--font-sans)",
        });
        const { svg } = await mermaid.render(`mermaid-${id}-${theme}`, chart);
        if (!cancelled) setSvg(svg);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [chart, theme, id, near]);

  return (
    <figure className="not-prose my-6 space-y-2">
      <div
        ref={ref}
        role="img"
        aria-label={`${caption}. ${description ?? "Diagram source: " + chart.replace(/\s+/g, " ")}`}
        className="flex min-h-32 items-center justify-center overflow-x-auto rounded-[var(--radius-md)] border border-card-border bg-card p-4 [&_svg]:h-auto [&_svg]:max-w-full"
      >
        {svg ? (
          <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
        ) : failed ? (
          <pre className="whitespace-pre-wrap text-sm text-body">{chart}</pre>
        ) : (
          <p className="text-sm text-secondary">Drawing diagram…</p>
        )}
      </div>
      <figcaption className="text-sm text-secondary">{caption}</figcaption>
    </figure>
  );
}
