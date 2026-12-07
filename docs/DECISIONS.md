# Decisions log

Each entry records what was decided, why, and what was rejected. Newest entries are at the bottom.

### D1. Work on a branch, one commit per step
All restructure work lives on `restructure/cs2`. Each phase or step is a separate Conventional Commit, so any single change can be undone with `git revert <sha>` without losing the rest. `main` is untouched until the branch is merged.

### D2. Rewrite authorship of the existing history
At the owner's request, every commit on `main` was rewritten so that the author and committer are `arcaenux`, and `Co-Authored-By` trailers naming AI tools were removed. File contents are byte-identical (`git diff backup/original-main main` is empty). The original history is kept on the local branch `backup/original-main` as a safety net. Pushing the rewritten `main` requires a force-push, which waits for the owner's explicit go-ahead because it cannot be undone remotely.

### D3. Content pipeline: `@next/mdx` + frontmatter + a validation script
See RESEARCH §3. The key reason is per-lesson code splitting: a lesson MDX file `import`s exactly the simulators it uses. Velite and Content Collections would need every simulator in one global component map. Frontmatter is validated with Zod in `scripts/build-content.mjs`, which runs before `dev`, `build` and the tests, so broken metadata fails fast.

### D4. Practice tools stay as static route folders
Exam rooms, Passco sheets, labs and quizzes keep their own page files under `courses/<course>/practice/<tool>`. A single dynamic page with a big `switch` would make one route entry reference every question bank (some over 300 kB). Static segments take priority over `[module]`, so there is no clash.

### D5. Keep existing simulators where they are
The ~150 simulator components already sit in per-course feature folders. Moving them would create noise and risk for no gain. New shared code goes into `components/{ui,layout,lesson,course,search,mdx}`.

### D6. Visual libraries
* **Shiki** for code. It replaces react-syntax-highlighter, which was the heaviest client dependency. MDX code is highlighted at build time. The interactive `CodeBlock` used by simulators loads `shiki/core` with only the C++ grammar, on demand.
* **KaTeX** for maths, rendered at build time, with MathML for screen readers.
* **Mermaid** for text diagrams. It is about 1 MB, so it is lazy-loaded only on lessons that contain a `<Mermaid>`.
* **Apache ECharts** (modular `echarts/core`) for charts, lazy-loaded. Chosen over Observable Plot because it handles interactivity, touch and large series well, and over D3 because lesson authors should never write drawing code.
* **React Flow** for interactive node graphs (the DC power-supply pipeline), lazy-loaded and non-draggable by default (WCAG 2.5.7).
* **Not added:** Motion, D3, Excalidraw/Rough.js. No lesson needs them yet, and "fewer, well-maintained dependencies" is a stated principle. The lazy wrapper pattern makes adding one later a single-file change.

### D7. Search: MiniSearch over a generated JSON index
Pagefind needs a static export. This app has API routes. MiniSearch is small and its index is fetched only when search opens.

### D8. Progress is stored locally
There are no user accounts, so lesson completion and "last visited" live in `localStorage` under one versioned key (`course-rundown:progress:v1`). The old per-room "visited sections" keys are not migrated: the unit they tracked (a scrolled-past section) no longer exists.

### D9. Slides are not committed
The electronics decks total about 52 MB. Committing them would bloat every clone forever. `content/slides/` is git-ignored except for a README that lists the expected files. Lesson metadata refers to decks by file name.

### D10. Branding
"Built by astrolab" appears only in the site footer, once, at `text-xs` in the muted colour at normal weight. It is removed from the header (`TopBar showCredit`) and from everywhere else.

### D11. Upgrade to Next 16.5 / React 19.3
These are minor and patch releases of versions already in use. They were checked against the bundled docs before upgrading. `@next/mdx` is pinned to the same version as `next`.
