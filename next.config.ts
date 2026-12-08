import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import { legacyRedirects } from "./lib/content/legacyRedirects";

const nextConfig: NextConfig = {
  // Lets .mdx files be imported as React components (lessons live in content/).
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  poweredByHeader: false,
  async redirects() {
    return legacyRedirects;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

// Plugins are given by package name (not imported) so they work with Turbopack,
// which can only receive serialisable options. See docs/RESEARCH.md §3.
const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-frontmatter", ["remark-mdx-frontmatter", { name: "frontmatter" }], "remark-gfm", "remark-math"],
    rehypePlugins: [
      "rehype-slug",
      ["rehype-katex", { output: "htmlAndMathml", throwOnError: false }],
      [
        "@shikijs/rehype",
        {
          themes: { light: "github-light", dark: "github-dark" },
          defaultColor: "light",
          langs: ["cpp", "c", "java", "sql", "python", "javascript", "typescript", "bash", "json", "text"],
        },
      ],
    ],
  },
});

export default withMDX(nextConfig);
