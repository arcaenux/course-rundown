# Plan: Course Rundown CS2 restructure

This plan follows `docs/AUDIT.md` and `docs/RESEARCH.md`. The reasoning behind each choice is in `docs/DECISIONS.md`.

## 1. New folder structure

```
app/
  layout.tsx                    root <html>, fonts, theme script, skip link
  not-found.tsx                 site-wide 404
  global-error.tsx              last-resort error page
  sitemap.ts, robots.ts
  (site)/                       route group: shared header + footer, no URL segment
    layout.tsx
    (lessons)/courses/<c>/<m>/<l>/page.tsx
                                GENERATED (git-ignored): one 8-line route per lesson that
                                imports its MDX and renders components/lesson/LessonPage
                                (see DECISIONS D12)
    page.tsx                    home
    loading.tsx, error.tsx
    courses/
      page.tsx                  course catalogue
      [course]/
        page.tsx                course overview: modules, lessons, progress, practice tools
      cpp/practice/{exam,passco,code-lab}/page.tsx
      networking/practice/{quiz,practice-bank,group-assignment}/page.tsx
      econs/practice/{exam,passco,lab,lab/business-cycle,lab/growth,lab/output-gap}/page.tsx
      discrete-maths/practice/{quiz,passco}/page.tsx
      statistics/practice/exam/page.tsx
      comm-skills/practice/exam-prep/page.tsx
    search/page.tsx
  admin/ …                      unchanged (own layout, noindex)
  api/ …                        unchanged (input limits tightened)
content/
  courses/<course>/course.json  course title, description, modules (slug, title, order)
  courses/<course>/<module>/<lesson>.mdx
  courses/<course>/<module>/<lesson>.body.tsx   body of a lesson migrated from CS1 (D13)
  slides/                       source decks (git-ignored, README only)
  generated/                    manifest.json + search-index.json (built, git-ignored)
components/
  ui/        Button, Card, Badge, Callout, Details, Kbd, VisuallyHidden, ProgressBar, EmptyState
  layout/    SiteHeader, SiteFooter, ThemeToggle, SkipLink, PageHeader
  lesson/    LessonLayout, CourseSidebar, Breadcrumbs, TableOfContents, PrevNext,
             ReadingProgress, MarkComplete, LegacyHashRedirect, Activity
  course/    CourseCard, ModuleList, PracticeToolCard, CourseProgress
  search/    SearchDialog, SearchResults
  mdx/       Mermaid, Chart, Graph, Math, Figure, Quiz/Answer, CodeBlock
  electronics/  DiodeIVExplorer, RectifierExplorer, … (lesson-specific interactives)
  cpp/ networking/ econs/ discreteMaths/ statistics/ … (existing simulators, unchanged)
lib/
  content/   schema.ts (Zod), manifest.ts (typed access, prev/next, breadcrumbs)
  progress/  useLessonProgress (localStorage)
  … existing data banks unchanged
scripts/build-content.mjs   validates frontmatter, writes manifest + search index
mdx-components.tsx          maps Markdown elements to design-system components
tests/unit (Vitest), tests/e2e (Playwright)
```

**Why this is better than before:** each lesson is one file with typed metadata, not one section of a 600-line page. Any classmate can add a lesson without touching React. Routing is generated from content, so the URL, breadcrumbs, sidebar, previous/next and search can never drift apart. Shared UI lives in one place, so the 100+ copies of the card class string become one `Card`. The existing simulators keep their per-course folders, so nothing about them changes.

## 2. New route map

```mermaid
flowchart TD
  Home["/"] --> Catalogue["/courses"]
  Home --> Search["/search"]
  Catalogue --> Course["/courses/:course"]
  Course --> Lesson["/courses/:course/:module/:lesson"]
  Lesson -- "previous / next" --> Lesson
  Course --> Practice["/courses/:course/practice/:tool"]
  Lesson -- breadcrumbs --> Course
  Search --> Lesson
  Admin["/admin/login"] --> Dash["/admin"]
```

### Migration table (all permanent redirects, in `next.config.ts`)

| Old | New |
| --- | --- |
| `/cpp` | `/courses/cpp` |
| `/cpp/exam` · `/cpp/passco` · `/cpp/code-lab` | `/courses/cpp/practice/exam` · `…/passco` · `…/code-lab` |
| `/networking` | `/courses/networking` |
| `/networking/quiz` · `/practice-bank` · `/group-assignment` | `/courses/networking/practice/quiz` · `…/practice-bank` · `…/group-assignment` |
| `/econs` | `/courses/econs` |
| `/econs/exam` · `/econs/passco` | `/courses/econs/practice/exam` · `…/passco` |
| `/econs/lab` and `/econs/lab/:sim` | `/courses/econs/practice/lab` and `…/lab/:sim` |
| `/discrete-maths` | `/courses/discrete-maths` |
| `/discrete-maths/quiz` · `/passco` | `/courses/discrete-maths/practice/quiz` · `…/passco` |
| `/statistics` | `/courses/statistics` |
| `/statistics/exam` | `/courses/statistics/practice/exam` |
| `/comm-skills` | `/courses/comm-skills` |
| `/<old room>#part-N` (in-page anchors) | The course page reads the hash and forwards to the lesson whose frontmatter lists that id in `legacyIds` |

### Old part → new lesson

| Course | Module | Lessons (old anchor) |
| --- | --- | --- |
| cpp | foundations | basics-cheatsheet (part-0), functions-and-pointers (part-1) |
| cpp | object-oriented-programming | classes-and-objects (2), encapsulation (3), abstraction (4), inheritance (5), polymorphism (6) |
| cpp | revision | speed-tables (7), mcq-drill (8), output-prediction-drill (9) |
| networking | fundamentals | networking-fundamentals (n-part-0), components-and-architecture (1), topologies (2), scalability-and-design (3), security-and-safety (4) |
| networking | ip-addressing | ipv4-and-address-classes (5), subnet-masks (6), subnetting-calculator (7), flsm-and-vlsm (8), cidr (9) |
| networking | protocols | protocols-and-media-access (10), tcp-ip-and-osi (11) |
| networking | revision | speed-tables (12), subnetting-drill (13), mcq-drill (14), midsem-quiz (15) |
| econs | national-income | cheatsheet (e-part-0), circular-flow (1), income-determination (2), measuring-national-income (3) |
| econs | macroeconomic-problems | business-cycle-and-growth (4), unemployment (5), inflation (6), phillips-curve (7) |
| econs | open-economy | balance-of-payments (8), exchange-rates (9) |
| econs | policy | four-objectives (10), money-and-banking (11), monetary-and-fiscal-policy (12) |
| econs | revision | mcq-drill (13) |
| discrete-maths | logic-and-proof | orientation (dm-part-0), propositional-logic (1), quantifiers-and-inference (2), proof-techniques (3) |
| discrete-maths | sets-functions-algorithms | sets (4), functions-and-sequences (5), algorithms (6), induction-and-recursion (7) |
| discrete-maths | counting-and-relations | counting (8), relations (9) |
| discrete-maths | graphs-and-trees | graphs (10), trees (11) |
| discrete-maths | revision | mcq-drill (12) |
| statistics | descriptive-statistics | orientation (stats-part-0) … empirical-rule (7) |
| statistics | probability | probability (8), counting-techniques (9), random-variables (10), discrete-distributions (11), normal-distribution (12) |
| statistics | revision | formula-cheatsheet (13), mcq-drill (14) |
| electronics (new) | semiconductor-fundamentals, pn-junction, diodes, diode-applications | 11 new lessons written from the CSM 251 slides |
| comm-skills | (no lessons yet) | the exam-prep room becomes a practice tool; the course page shows an empty state |

The feedback form moves from every room's last section to each course overview page.

## 3. Information architecture and user flows

* **Global nav (header):** logo → home, Courses, Search (also opens with `/` or Ctrl/⌘-K), theme toggle.
* **Course page:** title, description, overall progress bar, "Continue where you left off", modules as ordered lists of lessons with ✓ for completed ones, practice tools, feedback.
* **Lesson page:** breadcrumbs (Courses › Course › Module › Lesson). Left: the course sidebar (collapsible `<details>` on mobile). Centre: the lesson, with meta (estimated time, prerequisites, source slides), objectives at the top, then content. Right: an "On this page" table of contents (on wide screens). A reading-progress bar sits under the header. Previous/next cards and a "Mark as complete" button come at the end.
* **Flow:** Home → Courses → Course → first or "continue" lesson → read, interact, answer the practice questions → mark complete → Next lesson. The course page reflects the progress.
* **Search:** fuzzy search over title, summary, headings, tags and body. Results show course › module and link straight to the lesson.

## 4. Design system

Tokens are CSS variables in `app/globals.css` and exposed to Tailwind through `@theme inline`. Light and dark are switched by `data-theme` on `<html>`.

* **Colour:** `page`, `muted`, `card`, `card-border`, `heading`, `body`, `secondary` (raised to ≥4.5:1 contrast), `accent`/`accent-hover`, `accent-warm`, `success`, `error`, `info`, `warning`, each with a `-bg` tint. Code colours come from Shiki's dual themes, so the forced light "code island" in dark mode goes away.
* **Typography:** Geist Sans and Mono. Scale: `text-xs` 12, `sm` 14, `base` 16, `lg` 18, `xl` 20, `2xl` 24, `3xl` 30, `4xl` 36. Lesson body uses `.prose-lesson` at 17px/1.7 with a max line length of about 72ch.
* **Spacing:** Tailwind's 4px scale. Page gutters `px-4 sm:px-6 lg:px-8`. Max widths: content 72ch, layout 1440px.
* **Radius:** `--radius-sm` 8px, `--radius-md` 12px, `--radius-lg` 16px, `--radius-full`.
* **Shadows:** `--shadow-sm` (cards), `--shadow-md` (hover, popovers), `--shadow-lg` (dialogs). Dark mode uses border emphasis instead of shadow.
* **Motion:** 150–200 ms transitions. Everything is disabled under `prefers-reduced-motion`.
* **Shared components:** Button (primary/secondary/ghost, sizes, renders `Link` when given `href`), Card, Badge, Callout (note/tip/warning/mistake/example), Details (expandable answer), ProgressBar, EmptyState, PageHeader, Breadcrumbs, CourseSidebar, TableOfContents, PrevNext, ReadingProgress, MarkComplete, Activity (the titled frame that wraps every simulator), CodeBlock, Mermaid, Chart, Graph, Math, Figure, SearchDialog.

## 5. Lesson content schema (frontmatter, validated by Zod)

```yaml
title: "Diode circuit models"            # required
slug: diode-circuit-models               # required, kebab-case, matches the file name
course: electronics                      # required, must exist in content/courses
module: diodes                           # required, must exist in course.json
order: 3                                 # required, position inside the module
summary: "One or two sentences."         # required
objectives: ["…", "…"]                   # required, at least 1
estimatedMinutes: 25                     # required
prerequisites: ["electronics/pn-junction/biasing-and-breakdown"]   # optional lesson ids
tags: ["diode", "circuit analysis"]      # optional
sourceSlides: ["THE diode2023.pdf"]      # optional, file names in content/slides
legacyIds: ["part-5"]                    # optional, old in-page anchors that redirect here
```

## 6. Implementation checklist (in order)

1. [x] Audit, research, plan (phases 1–3).
2. [ ] Upgrade Next/React. Add the MDX pipeline (`@next/mdx`, remark/rehype plugins, `mdx-components.tsx`). Add Zod, gray-matter, MiniSearch.
3. [ ] Build the content script plus a typed manifest API (`lib/content`).
4. [ ] Design tokens and the shared UI, layout and lesson components.
5. [ ] Routes: `(site)` group, catalogue, course page, lesson page, practice pages moved, search page. Add loading, error and 404 states.
6. [ ] Convert every old room section into MDX lessons (script-assisted, then reviewed). Add the comm-skills course.
7. [ ] Redirects (server and legacy hash). Remove the old room pages.
8. [ ] Visual components: Mermaid, Chart, Graph, Math, CodeBlock (Shiki). Remove react-syntax-highlighter.
9. [ ] Electronics course: 11 lessons from the slides, plus interactive explorers.
10. [ ] Branding: credit only in the footer, small and muted.
11. [ ] Fix all lint errors. Tighten API input validation. Remove the unused public SVGs.
12. [ ] Tests: Vitest (manifest, prev/next, search, redirects) and Playwright (navigation, prev/next, search, redirects).
13. [ ] Verify: build, lint, types and tests. Visit every route at 360, 768, 1280 and 1920 px. Run Lighthouse.
14. [ ] README, CHANGELOG-RESTRUCTURE, DECISIONS.

Every step is its own commit on `restructure/cs2`, so any one can be reverted with `git revert <sha>`.
