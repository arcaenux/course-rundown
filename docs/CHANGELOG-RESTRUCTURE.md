# Restructure changelog (branch `restructure/cs2`)

What changed between `main` and this branch, why, and what is still open. Decisions and their reasons are in
[DECISIONS.md](DECISIONS.md); the starting point is in [AUDIT.md](AUDIT.md).

## Undoing any of it

Every step is its own commit, so any one can be undone with `git revert <hash>`. To drop the whole restructure,
keep using `main`, which this branch has not changed. The original history, before the authorship rewrite, is kept
on the local branch `backup/original-main`.

| Commit | What it does | Safe to revert alone? |
| --- | --- | --- |
| `dc517f3` docs: audit | Adds `docs/AUDIT.md` | Yes |
| `103659b` docs: plan | Adds research, plan, decisions | Yes |
| `c160606` refactor: restructure | The new site: content pipeline, design system, all routes, migrated lessons | Only together with every later commit (they build on it) |
| `7621e79` docs | Records generated routes and migrated bodies (D12–D14) | Yes |
| `8dad981` feat(electronics) | The 11 Electronics lessons and two explorers | Yes |
| `e0f72a2` fix(api) | Input limits; Secure cookie only in production | Yes |
| `ec12970` chore | Removes unused scaffold SVGs | Yes |
| `d18157b` fix: lint | Resolves every lint error | Yes |
| `593c244` test | Unit and end-to-end tests | Yes |
| `bb5d7ce` chore | Stops tracking `.claude/settings.local.json` (file kept on disk) | Yes |
| `28a1d79` fix(layout) | Global guards against horizontal scrolling on phones | Yes |
| `1c611dd` perf | Charts, diagrams and graphs load when scrolled near; KaTeX CSS only on lessons | Yes |
| `5b77b16` fix(layout) | Three simulators fit 360 px screens | Yes |
| final commit | README and this changelog | Yes |

## Structure

- **Courses → modules → lessons.** Content lives in `content/courses/<course>/<module>/<lesson>.mdx` with validated
  frontmatter (title, slug, course, module, order, summary, objectives, estimated time, prerequisites, tags, source
  slides). Before, each course was one long page with numbered "parts".
- **New URLs:** `/courses`, `/courses/<course>`, `/courses/<course>/<module>/<lesson>`, and practice tools at
  `/courses/<course>/practice/<tool>`.
- **Nothing was lost:** all 68 sections of the old course pages became lessons (bodies kept verbatim in
  `.body.tsx` files), and all 16 practice pages moved intact.
- **Old links keep working:** 19 permanent (308) redirects, plus client-side mapping of old `#part-N` anchors.
- **Generated lesson routes:** one tiny route per lesson, so each lesson ships only its own JavaScript. Every lesson
  page now loads about 121 kB of JavaScript (gzip). The first dynamic-route version loaded 1014 kB on every lesson.

## Design and accessibility

- One token-based design system (colours, radii, shadows) for light and dark mode. Accent colours pass WCAG AA
  contrast in both themes (167 `text-white` uses on coloured buttons now use a contrast token).
- Shared components: Button, Card, Badge, Callout, Details, EmptyState, ProgressBar, PageHeader.
- Loading, error, empty and 404 states; a skip link; visible focus; 24 px minimum targets; anchored headings clear
  the sticky header; reduced-motion support.
- Every route was checked at 360 and 768 px, and key pages at 1280 and 1920 px. Five pages were wider than a 360 px
  phone: a long unbroken word in a summary, text inputs in flex rows, and three simulators with fixed-width rows. All
  are fixed, the first two with global rules.

## Learning features

- Lesson page: breadcrumbs, course sidebar with completion ticks, table of contents, reading progress bar,
  objectives, prerequisites, source decks, "Mark as complete", previous/next across modules.
- Search across every lesson (header button, `/` or Ctrl/⌘-K, and `/search?q=`).
- Progress is stored in the browser (`localStorage`, key `course-rundown:progress:v1`).

## Visual components (all MIT/BSD/Apache-licensed)

KaTeX (maths, server-rendered), Mermaid (text diagrams), Apache ECharts (charts), React Flow (node graphs), Shiki
(code highlighting). Mermaid, ECharts and React Flow are lazy-loaded. `react-syntax-highlighter` was removed.

## Electronics (CSM 251), new

Eleven lessons written from the course decks: energy bands, intrinsic semiconductors, doping, junction formation,
biasing and breakdown, the ideal diode, the diode equation, diode circuit models, types of diodes, rectifiers, and
filters and regulators. Each has objectives, worked examples (the slides' own where they exist), common mistakes, a
summary and practice questions. Two interactive explorers: the diode I–V curve and rectifier waveforms with a
capacitor filter.

Where the decks disagree, the lesson says so rather than picking silently:

- Silicon's band gap: 1.1 eV on one slide, 1.2 eV on another.
- Junction barrier: "0.1–0.3 V" in one text against 0.6–0.8 V in the Sedra/Smith slides.

Values derived from the slides rather than stated in them are labelled as such, for example the PIV of full-wave
rectifiers.

## Quality

- `npm run lint`: 0 errors, 0 warnings (was 77 errors and 14 warnings). Apostrophes escaped, autoplay effects
  restructured, ref access moved out of render.
- `npm run typecheck`: clean. `npm test`: 18 unit tests. `npm run test:e2e`: 16 browser tests (8 scenarios on desktop
  and mobile).
- API: feedback comments are capped at 2000 characters, session ids must look like UUIDs, user-agent strings are
  truncated, and the admin cookie is `Secure` only in production, so admin login works on `http://localhost`.
- Removed unused scaffold SVGs. Stopped tracking a personal `.claude/settings.local.json`.
- Branding: "Built by @astrolab" appears once per page, in the footer, at `text-xs`, normal weight, muted colour.
  It is nowhere else.

## Lighthouse

Measured on a production build served locally. This machine is slow: its Lighthouse benchmark index is about 1000–1300,
where a typical development laptop scores 1500–2500.

| Page | Preset | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- | --- |
| Home | Desktop | 99 | 100 | 100 | 100 |
| Lesson (the diode equation, with explorer, chart and maths) | Desktop | 92 | 100 | 100 | 100 |
| Home | Mobile (throttled) | 85 | 100 | 100 | 100 |
| Lesson | Mobile (throttled) | 75 | 100 | 100 | 100 |

Before the lazy-loading change the mobile scores were 78 and 53. Mobile performance is still below 90. What remains
is mostly React's own runtime (about 0.5–0.7 s of script time under Lighthouse's 4× CPU slowdown) and, on the lesson,
a large DOM from MathML maths. Both need bigger changes to improve: fewer client components in the lesson layout, and
moving maths to HTML-only output with its own text alternative.

## Still open

- **`CSM 251 BY DANIEL ADJEI.pdf`** is a scanned 20-page MCQ booklet with answers. It needs OCR and a careful
  transcription before it can become an Electronics practice bank; not done yet.
- **`The diode2025.ppt`** (old binary PowerPoint format) could not be read without LibreOffice. The 2021 and 2023
  diode decks cover the same material and were used instead.
- **OOP rapid-revision PDF:** the C++ course still ships the starter MCQs and output snippets noted in the old README,
  until that PDF is added.
- **`@vercel/postgres` is deprecated** upstream (Vercel now points to Neon's driver). It still works; switching is a
  separate change to `lib/db.ts`.
- The rewritten `main` history (all commits authored by arcaenux, AI co-author trailers removed) exists **locally
  only**. Publishing it needs a force-push, which has not been done.
