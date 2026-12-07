import katex from "katex";

/**
 * Renders TeX with KaTeX on the server (no JavaScript sent to the browser).
 * Lessons can also write $inline$ and $$block$$ maths directly; use this
 * component when the formula sits inside other JSX.
 *   <Math tex="I_D = I_S\left(e^{V_D/nV_T}-1\right)" block />
 */
export default function Math({ tex, block = false, label }: { tex: string; block?: boolean; label?: string }) {
  const html = katex.renderToString(tex, { displayMode: block, throwOnError: false, output: "htmlAndMathml" });
  const Tag = block ? "div" : "span";
  return (
    <Tag
      className={block ? "katex-block my-4 overflow-x-auto py-1 text-center" : undefined}
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
