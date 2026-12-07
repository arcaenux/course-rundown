"use client";

import { useEffect, useState } from "react";

// Shiki highlighter, created once on first use with only the grammars we need.
// It is loaded lazily, so pages show plain code instantly and colours appear a moment later.
import type { HighlighterCore } from "shiki/core";
type Highlighter = HighlighterCore;
let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = Promise.all([
      import("shiki/core"),
      import("shiki/engine/javascript"),
      import("shiki/langs/cpp.mjs"),
      import("shiki/themes/github-light.mjs"),
      import("shiki/themes/github-dark.mjs"),
    ]).then(([core, engine, cpp, light, dark]) =>
      core.createHighlighterCore({
        langs: [cpp.default],
        themes: [light.default, dark.default],
        engine: engine.createJavaScriptRegexEngine(),
      })
    );
  }
  return highlighterPromise;
}

/** A syntax-highlighted code block that follows the light/dark theme. */
export default function CodeBlock({ code, language = "cpp" }: { code: string; language?: string }) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    if (language !== "cpp") return; // plain text blocks need no highlighting
    let alive = true;
    getHighlighter()
      .then((h) => {
        if (!alive) return;
        setHtml(
          h.codeToHtml(code, {
            lang: "cpp",
            themes: { light: "github-light", dark: "github-dark" },
            defaultColor: "light",
          })
        );
      })
      .catch(() => {
        // Highlighting is a nicety: keep showing the plain code.
      });
    return () => {
      alive = false;
    };
  }, [code, language]);

  const frame =
    "overflow-x-auto rounded-[var(--radius-md)] border border-card-border bg-code-bg text-sm leading-relaxed [&_pre]:!bg-transparent [&_pre]:p-4 [&_code]:font-mono";

  return html ? (
    <div className={frame} dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <div className={frame}>
      <pre className="p-4 text-code-text">
        <code>{code}</code>
      </pre>
    </div>
  );
}
