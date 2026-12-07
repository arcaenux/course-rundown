# Audit: Course Rundown before the CS2 restructure

Audited on 2026-12-07 at commit `77abc55` (now `main` after the authorship rewrite; the tree is byte-identical).

## 1. Stack inventory

| Area | What is used | Notes |
| --- | --- | --- |
| Framework | Next.js **16.2.10** (App Router, Turbopack builds) | 16.5.1 is the latest. The `proxy.ts` file is Next 16's replacement for `middleware.ts`. |
| Language | TypeScript 5.9 (`strict: true`) | Type-check passes with 0 errors. |
| UI | React 19.2.4 | 132 of the ~200 component files are client components (`"use client"`). |
| Styling | Tailwind CSS v4 (`@tailwindcss/postcss`) + CSS variables in `app/globals.css` | Good token base (light and dark). 34 inline `style={{…}}` uses, nearly all for computed SVG/bar widths. |
| Fonts | `geist` package (Geist Sans/Mono) | Fine. The same fonts are also available through `next/font/google`, but the package is small and works. |
| Code highlighting | `react-syntax-highlighter` (Prism, `oneLight`) | Only used by `components/CodeBlock.tsx`. It is heavy (~200 kB of grammars) and ships on the client. **Replace with Shiki at build time.** |
| Database | `@vercel/postgres` 0.10 (Neon) | Used only by `lib/db.ts` for the feedback and analytics tables. Vercel has **deprecated** `@vercel/postgres` in favour of Neon's own driver. It still works, so it is kept and flagged for later (see the restructure changelog). |
| Auth | Hand-written HMAC-signed cookie (`lib/adminSession.ts`) checked by `proxy.ts` | Small and correct (Web Crypto, constant-time password compare). |
| Hosting | Vercel (from README/SPEC) | |
| Package manager | npm (`package-lock.json`) | `package.json` name is still `simulator`, the scaffold name. |
| Lint | ESLint 9 + `eslint-config-next` 16 (core-web-vitals + TS) | **84 errors, 14 warnings** (see §5). |
| Tests | **None** | No test runner, no tests. |

### Dependencies

| Package | Status |
| --- | --- |
| next 16.2.10 | Outdated (16.5.1). Upgrade together with eslint-config-next. |
| react / react-dom 19.2.4 | Outdated (19.3.1). |
| react-syntax-highlighter 16.1.1 | Used once. Heavy. **Replace with Shiki.** |
| @types/react-syntax-highlighter | Goes away with the above. |
| @vercel/postgres 0.10 | Deprecated upstream. Keep for now. |
| geist 1.7.2 | Outdated (1.9.2); used. |
| tailwindcss / @tailwindcss/postcss 4.3.2 | Patch update available. |
| @types/node ^20 | Node 24 is used locally; fine for now. |

`npm audit`: 19 vulnerabilities (2 critical, 9 high, 8 moderate). All are transitive (`ws`, `zod`, `source-map-js`, and others pulled in by `@vercel/postgres`/Neon and the ESLint toolchain), and all report fixes through `npm audit fix`.

No unused dependencies and no unused source modules were found (every file under `components/` and `lib/` is imported somewhere).

## 2. Route map (before)

| Route | Renders | Data source |
| --- | --- | --- |
| `/` | Marketing home: hero, six "room" cards, features, FAQ | Hard-coded arrays in `app/page.tsx` |
| `/cpp` | One very long page: 10 "parts" (Basics → Output drill) + feedback form | `lib/curriculum.ts`, `lib/foundations.ts`, `lib/basics.ts`, `lib/mcqBank.ts`, … |
| `/cpp/exam` | Timed exam room | `lib/examBank.ts` |
| `/cpp/passco` | Past-question cheatsheet | `lib/passcoBank.ts` |
| `/cpp/code-lab` | Code-completion lab | `lib/cpp/codeCompletionBank.ts` |
| `/networking` | Long page, 16 parts | `lib/networking/*` |
| `/networking/quiz` | Concept quiz | `lib/networking/quizBank.ts` |
| `/networking/practice-bank` | CSM 152 practice bank | `lib/networking/practiceBank.ts` |
| `/networking/group-assignment` | 67 kB hand-written page | Inline JSX |
| `/econs` | Long page, 14 parts | `lib/econs/*` |
| `/econs/exam`, `/econs/passco` | Exam room, Passco quiz | `lib/econs/examBank.ts`, `passcoBank.ts` |
| `/econs/lab` (+ `/business-cycle`, `/growth`, `/output-gap`) | Simulation lab | `lib/econs/lab/*` |
| `/discrete-maths` | Long page, 13 parts | `lib/discreteMaths/*` |
| `/discrete-maths/quiz`, `/discrete-maths/passco` | Quiz room, Passco | `quizBank.ts`, `passcoBank.ts` |
| `/statistics` | Long page, 15 parts | `lib/statistics/*` |
| `/statistics/exam` | Exam room | `lib/statistics/examBank.ts` |
| `/comm-skills` | Single exam-prep room | `lib/commSkills/*` |
| `/admin/login`, `/admin` | Admin login and analytics (noindex) | Postgres |
| `POST /api/feedback`, `/api/track`, `/api/admin/login`, `/api/admin/logout` | JSON APIs | Postgres |
| `/icon` | Generated favicon | `app/icon.tsx` |

Inside each room, navigation is by in-page anchors (`#part-3`, `#n-part-7`, `#e-part-2`, `#dm-part-10`, `#stats-part-12`) driven by `SyllabusRail`.

```mermaid
flowchart TD
  Home["/"] --> Cpp["/cpp (10 parts, one page)"]
  Home --> Net["/networking (16 parts)"]
  Home --> Eco["/econs (14 parts)"]
  Home --> DM["/discrete-maths (13 parts)"]
  Home --> Stats["/statistics (15 parts)"]
  Home --> Comm["/comm-skills"]
  Cpp --> CppExam["/cpp/exam"] & CppPass["/cpp/passco"] & CppLab["/cpp/code-lab"]
  Net --> NetQuiz["/networking/quiz"] & NetBank["/networking/practice-bank"] & NetGA["/networking/group-assignment"]
  Eco --> EcoExam["/econs/exam"] & EcoPass["/econs/passco"] & EcoLab["/econs/lab"]
  EcoLab --> L1["/econs/lab/business-cycle"] & L2["/econs/lab/growth"] & L3["/econs/lab/output-gap"]
  DM --> DMQuiz["/discrete-maths/quiz"] & DMPass["/discrete-maths/passco"]
  Stats --> StatsExam["/statistics/exam"]
  Admin["/admin/login (unlinked)"] --> AdminDash["/admin"]
```

## 3. Content model (before)

All content is **TypeScript hard-coded in the repo**. Nothing is in Markdown, JSON or the database.

* **Prose** (headings, intros, "Try this" instructions) is written inline as JSX in each `app/<room>/page.tsx`.
* **Structured explanations** are typed TS arrays: `lib/foundations.ts`, `lib/basics.ts`, `lib/<course>/fundamentals.ts`, `workedProblems.ts`, `comparisonTables.ts`, `formulaSheet.ts`.
* **Question banks** are large TS arrays (up to 306 kB each): `examBank`, `passcoBank`, `quizBank`, `mcqBank`, `practiceBank`, `codeCompletionBank`, `conceptBank`, `pastQuestions`.
* **Table of contents** per room is a hand-maintained `curriculum.ts` whose ids must match `<section id>`s in the page.
* **Interactive simulators** are ~150 client components under `components/<course>/`.
* **Progress** is stored in `localStorage` per room (`cpp_visited_parts`, …) as "sections that scrolled into view". The exam and code lab have their own progress keys.

## 4. Problems found (most severe first)

### High
1. **No lesson pages, only one huge page per course.** Every room renders all its parts at once (the `/networking` page alone mounts ~30 simulators). A student can't link to one lesson, there's no previous/next, and the first load ships every simulator for that course.
2. **84 lint errors** (detail in §5), including 16 `react-hooks/set-state-in-effect` errors that cause extra renders, and a mutated variable in render (`ChartTypeExplorer`).
3. **No tests** of any kind.
4. **No loading, error or 404 pages.** There is no `not-found.tsx`, `error.tsx` or `loading.tsx` anywhere, so a bad URL shows the default Next 404 and a crash shows a blank screen.
5. **No search.**
6. **Branding credit in the wrong places.** "Built by @astrolab" appears in the header (`TopBar showCredit`, on 18 pages) **and** in the footer at `text-xl` size with a bold-ish monospaced name.

### Medium
7. **Duplicated components:** `ProofWalkthrough` (discreteMaths vs statistics, 3-line diff), `PermutationCombinationCalculator` (two versions), `QuizRoom`/`QuizQuestionCard` (discreteMaths vs networking), `PassQuestionCard` vs `EconsPassQuestionCard`.
8. **Repeated one-off styling:** the same card class string (`rounded-2xl border border-card-border bg-card shadow-[0_1px_3px_rgba(0,0,0,0.06)] p-5 sm:p-6`) is copied over 100 times, and the same "promo link" block is copied 3× on `/cpp`. A `PartHeading` component is redefined in every room page.
9. **Oversized files:** `app/networking/group-assignment/page.tsx` (67 kB), `app/networking/page.tsx` (40 kB, 667 lines), and question-bank files up to 306 kB that are imported into client components.
10. **Inconsistent naming:** anchor prefixes differ per room (`part-`, `n-part-`, `e-part-`, `dm-part-`, `stats-part-`). Folders mix `discreteMaths` (camelCase) with routes like `discrete-maths`. Localstorage keys are prefixed `cpp_` even for global analytics (`cpp_session_id`).
11. **Code highlighting on the client** with react-syntax-highlighter, plus code blocks are forced to a light "island" in dark mode.
12. **Accessibility:** `<a href="/cpp/exam">` is used instead of `next/link` for internal links (a full page reload). Heading order jumps from `h1` to `h3` in places. Many SVG simulators have no text alternative. There is no skip link. 62 unescaped quote errors are cosmetic, but they hide real errors in the lint output.
13. **Security:** `/api/feedback` accepts a comment of any length and `/api/track` a `sessionId` of any length, so the database can be filled with junk. There's no rate limiting. The admin cookie is `secure: true`, so admin login silently fails over plain `http://localhost`.

### Low
14. `package.json` name is `simulator`. The page title is "Course Helper" while the header says "Course Rundown".
15. Unused scaffold SVGs in `public/` (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) are not referenced anywhere.
16. README references `OOP_Rapid_Revision.pdf` placeholders. That content is still a starter set.
17. `SPEC.md` describes the original single-course app and is out of date.

## 5. Command results (baseline)

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` | ✅ 0 errors |
| `npm run build` | ✅ builds 31 routes (static except admin/api) |
| `npx eslint .` | ❌ 84 errors, 14 warnings |
| tests | none exist |

Lint errors by rule: `react/no-unescaped-entities` 62, `react-hooks/set-state-in-effect` 16, parsing/unknown (`null` rule id, mostly unused eslint-disable directives) 11, `@typescript-eslint/no-unused-vars` 2, `react-hooks/preserve-manual-memoization` 2, `prefer-const` 1, `react-hooks/exhaustive-deps` 1, `react-hooks/refs` 1, `react-hooks/immutability` 1, `react-hooks/use-memo` 1. They are spread over 53 files, mostly simulators.

## 6. What works well and must be kept

* **The simulators.** About 150 interactive components (memory/pointer playground, vtable dispatch, subnetting, Dijkstra, normal-distribution calculator, and more) are the core value. Every one of them must survive the restructure unchanged in behaviour.
* **The question banks** and their careful source notes (flagged typos, disclosed inferences).
* **The CSS-variable token system** with an explicit `data-theme` attribute and the no-flash theme script.
* **Local-only progress** (no accounts) and the privacy-friendly analytics.
* **The admin auth design:** small, dependency-free, constant-time compare.
* **Strict TypeScript** that already type-checks cleanly.
