<img src="public/logo.svg" alt="Course Rundown" width="260">

# Course Rundown

A learning platform for second-semester Computer Science courses. Each course is split into **modules** and
**lessons**. A lesson explains one idea step by step, works an example, points out the common mistake, and ends with
practice questions whose answers stay hidden until you ask. Many lessons include a live simulator or calculator.
Each course also has **practice tools**: timed exams, past-question (Passco) banks, quizzes and labs.

Courses: Introductory Electronics (CSM 251), C++ & OOP, IT Networking Fundamentals (CSM 152), Economics II
(ECON 152), Discrete Mathematics, Statistics, and Communication Skills (ENGL 158).

There are no accounts. Lesson progress is saved in your own browser, and the home page is a study dashboard built
from it: the lesson to continue, totals and a streak, this week's activity and the next lesson in each course.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Installs the dependencies. |
| `npm run dev` | Validates the content, then starts the dev server on http://localhost:3000. |
| `npm run content` | Validates every `course.json` and lesson, then regenerates the manifest, search index and lesson routes. |
| `npm run build` | Validates the content, then makes a production build. |
| `npm start` | Serves the production build (run `npm run build` first). |
| `npm run lint` | Runs ESLint over the whole project. |
| `npm run typecheck` | Regenerates content and Next's route types, then runs the TypeScript compiler. |
| `npm test` | Runs the unit tests (Vitest): manifest, prev/next, search and redirects. |
| `npm run test:e2e` | Runs the browser tests (Playwright) against a production build; run `npm run build` first. |
| `npm run check` | Lint, type-check, unit tests and build, in that order: run it before you push. |

Playwright uses its own Chromium (`npx playwright install chromium`). To use an installed browser instead, set
`PLAYWRIGHT_CHANNEL=msedge` (or `chrome`) when you run `npm run test:e2e`.

## Commit rules

Every commit is authored and committed by **arcaenux <arcaenux@gmail.com>**. The only co-author line allowed is
Claude's (`Co-Authored-By: Claude … <noreply@anthropic.com>`). `npm install` points git at `.githooks/`
(`git config core.hooksPath .githooks`), where:

- `commit-msg` refuses a commit whose author isn't arcaenux, or whose message has any other `Co-Authored-By:` line
  or a "Generated with" line;
- `pre-push` refuses to push any commit whose author, committer or message breaks the same rules.

## Folder structure

```
app/
  layout.tsx                 root layout: fonts, theme, skip link
  (site)/                    every public page (shared header and footer)
    page.tsx                 home
    courses/page.tsx         course catalogue
    courses/[course]/        course overview (modules, progress, practice tools)
    courses/<course>/practice/<tool>/page.tsx   practice tools (exams, Passco, quizzes, labs)
    (lessons)/               GENERATED lesson routes (git-ignored, do not edit)
    search/                  full search page
  admin/, api/               admin dashboard and API routes
  sitemap.ts, robots.ts, not-found.tsx, global-error.tsx
content/
  courses/<course>/course.json               course title, code, modules, practice tools
  courses/<course>/<module>/<lesson>.mdx     one lesson (frontmatter + MDX)
  courses/<course>/<module>/<lesson>.body.tsx  body of a lesson migrated from the old site
  slides/                    lecture decks (git-ignored; README lists them)
  generated/                 manifest.json (generated, git-ignored)
components/
  brand/       Logo and LogoMark (the route logo)
  dashboard/   the home dashboard
  ui/          design system: Button, Card, Badge, Callout, Details, EmptyState, ProgressBar
  layout/      AppRail (desktop icon rail), SiteHeader, SiteFooter, ThemeToggle, PageHeader
  lesson/      LessonPage, sidebar, table of contents, prev/next, reading progress, MarkComplete
  course/      CourseCard, CourseProgress, ModuleList, CourseIcon
  search/      search button, dialog and results
  mdx/         components lessons can use: Math, Mermaid, Chart, Graph, Figure, Question/Answer
  electronics/ DiodeIVExplorer, RectifierExplorer
  …            per-course simulators (cpp, networking, econs, discreteMaths, statistics, …)
lib/
  content/     schema (Zod), manifest access, legacy redirects
  search.ts, progress.ts, dashboard.ts, …  plus the question banks for each course
scripts/build-content.mjs    content validation and generation
tests/unit, tests/e2e        Vitest and Playwright tests
docs/                        audit, research, plan, decisions, restructure changelog
```

## Add a lesson

1. **Pick the module.** Open `content/courses/<course>/course.json`. Use one of the module `slug`s listed there, or
   add a new module (`{ "slug": "my-module", "title": "My module" }`) where it belongs in the order.
2. **Create the file** `content/courses/<course>/<module>/<lesson-slug>.mdx`. The file name is the URL slug: lowercase
   words joined with hyphens.
3. **Add the frontmatter** at the top:

   ```yaml
   ---
   title: "The ideal diode"
   slug: ideal-diode                 # must match the file name
   course: electronics               # must match the folder
   module: diodes                    # must match the folder
   order: 1                          # position in the module (unique within it)
   summary: "One or two sentences shown on cards, in search and under the title."
   objectives:
     - "Something the reader will be able to do"
   estimatedMinutes: 20
   prerequisites: ["electronics/pn-junction/biasing-and-breakdown"]   # optional: course/module/lesson
   tags: ["diode", "rectifier"]                                       # optional, helps search
   sourceSlides: ["ELECTRO2-The diode2021.pdf"]                       # optional: deck file names
   ---
   ```

4. **Write the lesson** in Markdown below the frontmatter. Use `##` for sections (they appear in the table of
   contents) and `$…$` / `$$…$$` for maths. A good lesson has: why it matters, the explanation in steps, a worked
   example, the common mistake, a summary, and practice questions.
5. **Run `npm run content`.** It tells you exactly what is wrong if a field is missing, a slug doesn't match, two
   lessons share an `order`, or a prerequisite doesn't exist.
6. **Run `npm run dev`** and open `/courses/<course>/<module>/<lesson-slug>`. The lesson appears in the sidebar,
   course page, search and prev/next automatically.

## Simulations

The site leans on hands-on simulations: change a number, watch the concept answer back. Three ships now, each
embedded in its lesson and lazy-loaded only when the reader scrolls near it:

- **p–n junction** (`electronics/pn-junction/junction-formation`): bias the junction and watch the depletion region,
  fixed ions, field and current respond.
- **Doping lattice** (`electronics/semiconductor-fundamentals/doping`): intrinsic, n-type or p-type; change doping and
  temperature and watch majority/minority carriers and the mass-action law.
- **Central Limit Theorem sampler** (`statistics/probability/normal-distribution`): draw samples from flat, skewed or
  bimodal populations and see the means turn into a Normal curve.

Mount one in a lesson like any component:

```mdx
import PNJunctionSim from "@/components/electronics/PNJunctionSim";

<PNJunctionSim />
```

The physics lives in pure, unit-tested TypeScript under `lib/sim/`, ambient motion is CSS, and Motion handles the
small UI motion. The full comparison of tools, the architecture and how to add the next simulation are in
[docs/SIMULATIONS.md](docs/SIMULATIONS.md).

## Visual components

All of these work in any `.mdx` lesson without importing them. Each one follows light and dark mode and has a text
alternative for screen readers. The heavy libraries (Mermaid, ECharts, React Flow) download only on lessons that use
them.

### Callout: notes, tips, worked examples, common mistakes

```mdx
<Callout type="mistake" title="Forgetting the second diode drop">
In a bridge, current passes through **two** diodes, so subtract 1.4 V.
</Callout>
```

`type` is one of `note`, `tip`, `warning`, `mistake`, `example`, `definition`.

### Math: formulas (KaTeX, rendered at build time)

Write `$V_T = kT/q$` inline or `$$ i = I_S\left(e^{v/nV_T} - 1\right) $$` on its own line. Inside other JSX, use
`<Math tex="I_D = \frac{V_{DD} - V_D}{R}" block />`.

### Mermaid: flowcharts and diagrams from text

```mdx
<Mermaid
  caption="Shown under the diagram"
  description="What the diagram shows, in words (read by screen readers)"
  chart={`flowchart LR
  A[Diffusion] --> B[Space charge] --> C[Drift] --> D[Equilibrium]`}
/>
```

### Chart: line, bar and scatter charts (Apache ECharts)

```mdx
<Chart
  title="Forward current against voltage"
  description="Current stays near zero, then rises steeply after about 0.6 V."
  series={[{ name: "i (mA)", data: [[0.5, 0.1], [0.6, 1], [0.7, 8]], smooth: true }]}
  xLabel="Voltage (V)"
  yLabel="Current (mA)"
  markers={[{ x: 0.7, label: "0.7 V" }]}
/>
```

For bar charts use `xType="category"`, `categories={[…]}` and `type: "bar"` on the series.

### Graph: node-and-arrow diagrams (React Flow)

```mdx
<Graph
  title="The stages of a DC power supply"
  description="AC mains feeds a transformer, then a rectifier, filter and regulator."
  nodes={[{ id: "ac", label: "AC mains" }, { id: "tx", label: "Transformer", detail: "steps voltage down" }]}
  edges={[{ from: "ac", to: "tx" }]}
/>
```

Nodes are laid out in order (`direction="vertical"` to stack them), or give a node `row` and `col`. Readers can pan
and zoom; nodes can't be dragged.

### Figure: a caption and text description around anything

```mdx
<Figure caption="The diode symbol" description="An arrow pointing into a bar; the bar is the cathode.">
  ![Diode symbol](/images/diode.svg)
</Figure>
```

### Question / Answer: practice with hidden answers

```mdx
<Question n={1} prompt="Find the current for a 6 V source and a 2 kΩ resistor.">
  <Answer>$I = 6 / 2000 = 3$ mA.</Answer>
</Question>
```

### Details: anything collapsible

```mdx
<Details summary="Show the derivation">…</Details>
```

### Code blocks

Fenced code blocks (` ```cpp `) are highlighted with Shiki at build time in both themes.

### Your own interactive component

Put a client component in `components/<course>/`, then import it at the top of the lesson:

```mdx
import DiodeIVExplorer from "@/components/electronics/DiodeIVExplorer";

<DiodeIVExplorer />
```

Each lesson gets its own JavaScript bundle, so a heavy simulator only loads on the lesson that uses it.

## Environment variables

Create `.env.local` (never commit it):

```bash
POSTGRES_URL=            # provided automatically by Vercel Postgres
ADMIN_PASSWORD=          # the admin login password
ADMIN_SESSION_SECRET=    # a long random string, e.g. `openssl rand -hex 32`
```

If `POSTGRES_URL` is unset, `/api/feedback` and `/api/track` log a warning and return success, so local and preview
builds work without a database (the admin dashboard is then empty).

The admin dashboard is not linked from the UI: visit `/admin/login` and sign in with `ADMIN_PASSWORD`.

## Deploying on Vercel

1. Import the GitHub repository into Vercel (it detects Next.js).
2. Add **Storage → Postgres** to inject `POSTGRES_URL`.
3. Add `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` under Project Settings → Environment Variables.
4. Redeploy.

## Old links

Every URL from the old site still works: `/cpp`, `/networking/quiz`, `/econs/lab/growth` and the rest redirect
permanently to their new pages (see `lib/content/legacyRedirects.ts`), and old in-page links such as `/cpp#part-4`
jump to the matching lesson.
