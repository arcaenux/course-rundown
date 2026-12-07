# Research: how to rebuild Course Rundown (Next.js 16)

Research was done on 2026-12-07. It used the Next.js 16 docs that ship inside `node_modules/next/dist/docs/` (this project's `AGENTS.md` asks for them because Next 16 differs from older versions) and web sources linked below.

## 1. Project and folder structure

**What the docs recommend** (`01-app/01-getting-started/02-project-structure.md`):
* Keep routing in `app/` and use **route groups** `(name)` to share a layout without adding a URL segment.
* Colocate private files next to routes, or keep shared code in top-level folders such as `components/` and `lib/`. Next does not prescribe one style. Both "split by feature" and "split by type" are supported.
* Use the special files `loading.tsx`, `error.tsx`, `not-found.tsx` and `global-error.tsx` for per-segment states.
* Server Components are the default. Add `"use client"` only to the interactive leaves. This matters here because ~130 simulators are client components and pages should stay server-rendered.

**Choice:** feature folders under `components/` (the existing per-course simulator folders already work this way), plus new shared folders (`components/ui`, `components/layout`, `components/lesson`, `components/mdx`, `components/search`). Content moves out of TSX into `content/`. One `(site)` route group gives every public page the same header and footer, while `/admin` keeps its own chrome.

## 2. Routing for a learning platform

Common practice in docs sites and course platforms (MDN, the Next.js docs themselves, Docusaurus, Nextra) is a **hierarchical slug URL** with breadcrumbs that mirror the path and previous/next links in reading order:

```
/courses/[course]/[module]/[lesson]
```

* **Slugs, not IDs**: readable, stable and shareable (`/courses/electronics/diodes/diode-circuit-models`).
* **Static generation**: `generateStaticParams` plus `dynamicParams = false` pre-renders every lesson and returns a real 404 for unknown slugs (from the MDX guide in the bundled docs).
* **Redirects** for old URLs: `redirects()` in `next.config.ts` (permanent 308), as documented in `01-app/02-guides/redirecting.md`. Hash fragments (`/cpp#part-5`) never reach the server, so a small client handler on the course page maps old anchors to the new lesson URLs.
* **Static segments win over dynamic ones**, so `courses/cpp/practice/exam` can stay a normal static page next to `courses/[course]/[module]/[lesson]`.

## 3. Content pipeline (Markdown/MDX with typed metadata)

Options compared:

| Option | Pros | Cons for this project |
| --- | --- | --- |
| **@next/mdx** (official) | First-party and versioned with Next. **MDX files can `import` components directly**, so every lesson only pulls in the simulators it uses (per-lesson code splitting). Works with Turbopack when plugins are named as strings. | No frontmatter or schema out of the box. Needs a small script to build the lesson list. |
| Velite | Typed collections, Zod-like schema, outputs JSON. | Compiles MDX to a string and renders it with a component *map*, so every simulator would have to be registered globally. That works against code splitting with ~150 heavy client components. Its Turbopack integration is community-maintained. |
| Content Collections | Typed collections with a good Next adapter. | Same "components map" model as Velite. One more build integration to maintain. |
| next-mdx-remote | Flexible remote content. | Same problem: no direct imports. Slower, because MDX is compiled at request or build time in user code. |

**Choice: `@next/mdx`**, plus `remark-frontmatter` and `remark-mdx-frontmatter` so lessons have YAML frontmatter, plus a **build script** (`scripts/build-content.mjs`) that reads all frontmatter with `gray-matter` and **validates it with Zod**. A typo in a lesson's metadata fails the build with a clear message. The script also writes the lesson manifest (ordering, prev/next) and the search index. That is the "typed metadata" benefit of Velite without giving up per-lesson imports.

Turbopack note: the docs say remark and rehype plugins must be given **by name as strings with serializable options** ("Using Plugins with Turbopack" in `02-guides/mdx.md`). Every plugin chosen below fits that rule.

## 4. Visualisation libraries

| Need | Choice | Why |
| --- | --- | --- |
| Code highlighting | **Shiki** (`@shikijs/rehype` at build time for MDX; `shiki/core` loaded on demand for the existing client `CodeBlock`) | VS Code grammars, dual light/dark themes through CSS variables, and zero runtime cost for MDX code. Replaces the heavier `react-syntax-highlighter`. |
| Maths | **KaTeX** via `remark-math` + `rehype-katex` (build time), plus a `<Math>` component | Fastest TeX renderer. Server-rendered HTML includes MathML for screen readers. |
| Diagrams from text | **Mermaid**, lazy-loaded in a `<Mermaid>` client component | Flowcharts, sequence and state diagrams written as text in the lesson. Re-themed when the site theme changes. |
| Standard charts | **Apache ECharts** (modular import), lazy-loaded `<Chart>` | Fast canvas/SVG charts with good touch support. Tree-shakeable `echarts/core`. |
| Node graphs | **React Flow (`@xyflow/react`)**, lazy-loaded `<Graph>` | Interactive pipelines and trees with keyboard support built in. |
| Animation | **Not added.** CSS transitions plus the existing hand-written step simulators | Fewer dependencies. Motion would add weight without a lesson that needs it yet. |
| Hand-drawn sketches | **Not added** (Excalidraw/Rough.js) | No current lesson needs a whiteboard look. Easy to add later behind the same lazy pattern. |
| Custom data viz | **Not added** (D3/Observable Plot) | ECharts covers the charts. The bespoke simulators already use plain SVG. |

## 5. Search

| Option | Notes |
| --- | --- |
| Pagefind | Indexes built HTML after a static export. This app is not a static export (it has API routes and the admin section), so it needs extra plumbing. |
| FlexSearch | Fastest option, but its API is low-level. |
| **MiniSearch** | ~6 kB, fuzzy and prefix search, and it loads a JSON index we generate ourselves. |

**Choice: MiniSearch**, with a JSON index built by the content script (title, summary, headings, tags and body text with JSX stripped). The index is **fetched only when search opens**, so it costs nothing on normal page loads.

## 6. Performance

* Static generation for every lesson and course page.
* Heavy libraries (Mermaid ~1 MB, ECharts, React Flow, Shiki core) load through `import()` inside client components, only when a lesson uses them.
* Question banks stay in the practice pages that use them, so they never ship with lessons.
* `next/font` (Geist) is self-hosted. Images use `next/image`.
* Lighthouse targets: 90+ on Performance, Accessibility, Best Practices and SEO.

## 7. Accessibility (WCAG 2.2 AA) and responsive design

The new AA criteria in 2.2 that affect this app:
* **2.4.11 Focus Not Obscured (Minimum).** The sticky header must not cover the focused element, so use `scroll-padding-top` and `scroll-margin-top`.
* **2.5.7 Dragging Movements.** Any drag interaction in a simulator needs a click or keyboard alternative. React Flow nodes are made non-draggable by default in `<Graph>`.
* **2.5.8 Target Size (Minimum).** Targets must be at least 24×24 CSS px, so buttons and nav links get a minimum height.
* Also: a skip link, landmarks (`header`/`nav`/`main`/`footer`), a single `h1` per page with ordered headings, visible `:focus-visible`, text alternatives for every chart or diagram (`<figure>` with a caption plus an `aria-label` or a visually hidden summary), `prefers-reduced-motion`, and colour contrast of at least 4.5:1 for both themes.
* Breakpoints tested: 360, 768, 1280 and 1920 px.

## Sources

* Next.js docs bundled with v16.5: `02-guides/mdx.md`, `01-getting-started/02-project-structure.md`, `02-guides/redirecting.md`, `03-api-reference/05-config/01-next-config-js/redirects.md`
* Next.js 16 release post: https://nextjs.org/blog/next-16
* Turbopack string-plugin support for MDX: https://github.com/vercel/next.js/issues/72917 and https://github.com/vercel/next.js/issues/72802
* `@next/mdx` package: https://github.com/vercel/next.js/tree/canary/packages/next-mdx
* Velite: https://velite.js.org and https://context7.com/zce/velite
* Static site search compared (Pagefind, Orama, FlexSearch): https://www.pistack.xyz/posts/2026-11-04-pagefind-vs-orama-vs-flexsearch-static-site-search/
* MiniSearch vs FlexSearch vs Lunr: https://npm-compare.com/flexsearch,lunr,minisearch
* What's new in WCAG 2.2 (W3C): https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
* WebAIM WCAG 2.2 checklist: https://webaim.org/standards/wcag/wcag22
* Shiki dual themes: https://shiki.style/guide/dual-themes
* KaTeX: https://katex.org · Mermaid: https://mermaid.js.org · Apache ECharts tree-shaking: https://echarts.apache.org/handbook/en/basics/import · React Flow accessibility: https://reactflow.dev/learn/advanced-use/accessibility
