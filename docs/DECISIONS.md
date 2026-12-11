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

### D12. One generated route file per lesson, not a dynamic `[lesson]` route
The first version used `courses/[course]/[module]/[lesson]/page.tsx` and `await import(`@/content/courses/${id}.mdx`)`. The bundler cannot know which lesson a template import needs, so it put every lesson's client code in one chunk. Every lesson page then downloaded every simulator: 1014 kB of JavaScript, measured from the production build. `scripts/build-content.mjs` now writes a small static route for each lesson into the git-ignored `app/(site)/(lessons)/` folder, and all shared layout lives in `components/lesson/LessonPage.tsx`. Each lesson now ships only its own components: 121 kB gzip on the pages measured, the same as the home page. URLs are unchanged. Unknown lesson URLs fall through to the 404 page.

### D13. Migrated lessons keep their JSX body in a sibling `.body.tsx`
The 68 CS1 sections were hand-written JSX with simulators, inline styles and many escaped entities. Rewriting them all as Markdown risked losing content, which the brief forbids. Each migrated lesson is an `.mdx` file that holds the metadata and renders `<LessonBody />` from `<slug>.body.tsx`, which holds the original JSX. Card wrappers became `<Activity>` and their headings `<ActivityTitle>`, so they get anchors and appear in the table of contents and search. New lessons (Electronics) are written in plain MDX. A migrated lesson can be moved to plain MDX one at a time later.

### D14. Communication Skills has no lessons
The old page was an exam-prep room, not a set of lessons. The course keeps its module listing with an empty state and links to the exam-prep practice tool.

### D15. Heavy visuals load when the reader scrolls near them
Lighthouse (mobile, throttled) on a lesson with an explorer, a chart and diagrams scored 53 for performance, with 2.5 s of blocking time: ECharts, Mermaid and React Flow were all downloaded and run during page load, even when they sat far below the fold. `useNearViewport` delays each library until its figure is within 400 px of the viewport. KaTeX's stylesheet moved from the global CSS to the lesson layout, so pages without maths don't download it.

### D16. Playwright can use an installed browser
The Chromium build Playwright downloads must match its version exactly. `PLAYWRIGHT_CHANNEL=msedge` (or `chrome`) runs the same tests in a browser that is already installed, which avoids a ~150 MB download on machines that have one.

### D17. Global guards against horizontal scrolling on phones
Two pages were wider than a 360 px screen. One had a long unbroken word ("reflexive/symmetric/antisymmetric/transitive") inside an auto-sized grid column; the other had text inputs in flex rows, which have a large built-in minimum width. `overflow-wrap: break-word` on `body`, `min-width: 0` on form controls, and explicit `minmax(0,1fr)` grid columns fix both cases, and any future ones like them.

### D18. Dashboard redesign (branch `redesign/dashboard-ui`)
The home page was a marketing landing page, but most visits come from students who are already partway through a course. It is now a study dashboard: a greeting, a "continue" banner for the lesson opened last, totals (lessons done, study time, streak, courses started), course cards that can be filtered by status, this week's activity, the next lesson in each course, and links to practice. Everything comes from the progress already saved in the browser, plus one new field (`lastLesson`), so there are still no accounts and nothing leaves the browser. Pure helpers in `lib/dashboard.ts` do the counting and are unit-tested.

The look follows the two reference dashboards the owner supplied: warm paper-coloured surfaces, ink-dark text, one indigo action colour, a sun-yellow highlight for the one thing to do next, large radii, and a slim icon rail on desktop (dashboard, courses, search, then one icon per course, each with a visible name on hover or focus). Below 1024 px the rail is hidden and the header carries the links. Each course has a tint so it can be recognised at a glance; the tints are design tokens with separate light and dark values.

The logo is a route: a path from a start point through a checkpoint to a yellow goal with a tick. That is what the site does: it runs you down each course one lesson at a time. The same route idea is drawn from real progress on the dashboard's "continue" banner. Files: `components/brand/Logo.tsx` (follows the theme), `app/icon.svg` (favicon), `public/logo.svg` and `public/logo-mark.svg`.

### D19. Simulations: Motion plus tested models, not a canned animation tool
We compared Motion, GSAP, anime.js, Rive, Lottie, Rapier, matter-js, Three.js and PhET/Falstad as references
(the table and links are in `docs/SIMULATIONS.md`). What a learning simulation needs is not a timeline but a
model the student can poke: change a bias or a sample size, get a correct answer back. So the physics lives in
pure, unit-tested TypeScript under `lib/sim/`, ambient motion is CSS keyframes (compositor-only, no React
re-renders), and Motion 15 (MIT) handles the small amount of UI motion, with `useReducedMotion` honoured.

The first three simulations are a p–n junction cross-section, a doping lattice, and a Central Limit Theorem
sampler, each embedded in its lesson and lazy-loaded with `next/dynamic` + `useNearViewport` so a lesson that does
not use it downloads neither Motion nor the simulator code.

### D19. Electronics practice is one past-question set
Electronics had questions only inside its lessons, so it showed no practice tools. The owner asked for the scanned past paper ("CSM 251 BY DANIEL ADJEI.pdf", 80 MCQs) as a single past-question set rather than a separate exam room. The scan was read page by page; circuit figures are described in words. Every answer was worked out independently. The handwritten key on the scan covers only Q1–24 and is wrong on Q8 (it gives kT, 0.025 eV, instead of the acceptor gap) and Q13 (all three statements are true). Those disagreements, and judgement calls on Q11, Q23, Q51 and Q59, are explained on the question. Q21 (unreadable figure polarity) and Q24 (no correct option) are left out and listed on the page. The Economics past-question room now takes a `sections` prop, so Electronics reuses it instead of copying it.

### D20. Electronics midsem and test questions
"Electronics Past Papers.pdf" is a set of phone photos from several CSM 251 midsems, tests and assignments. Most of its multiple-choice questions repeat the end-of-semester paper, so only the new ones were added, as a second practice tool (`/courses/electronics/practice/midsem`): 13 multiple-choice questions, plus 6 written questions with model answers. A written "forward or reverse biased?" question is split into one question per diode. Circled answers on the photos are wrong in five places (iterative V_D, piecewise-linear I_D, the donor gap, the truth table, the NAND–AND circuit); each says so on the question. Logic Q6–Q7 are left out because the gate symbols can't be read, and four pages of Linux and networking questions are from another course.

### D21. Java (CSM 281) course
A new course follows the CSM 281 2026/27 outline week by week: getting started, basics, control structures, arrays,
methods, exceptions, files, and object-oriented programming (14 lessons), written for students who have never
programmed. It also has a "Worked assignments" module that solves the Group 1 2023 assignment (final marks and KNUST
grades), the 2023 payroll lab, and the Fibonacci, prime, quadratic and standard-deviation exercises. Every Java program in
the lessons is complete and was compiled and run with JDK 21; the output shown is what it printed. Programs that read the
keyboard show a sample run, checked by piping in the same input.

The practice page is one past paper (F. Twum, 2018/19), photographed on pages 3 and 6–15: Section A's 45 questions run in
the shared past-question room, and Section B's three programs have worked answers, including a tested solution to the
survey question (its response "17" is out of range and is caught as an ArrayIndexOutOfBoundsException). Questions 1–9 and
14–29 weren't photographed. Q10, Q31, Q41 and Q58 explain their wording problems on the question.

The marks in the grading assignment and the payroll figures were read from low-resolution photos. `CodeBlock` now loads
the Java grammar as well as C++, and the course has its own icon (a cup) and tint.

### D22. GSAP diagram layer; React Flow removed
The owner found the diagrams lifeless and blocky. All diagrams now animate with GSAP (with DrawSVG, MotionPath and
ScrollTrigger, registered once in `components/anim/gsap.ts`). `Graph` renders a new SVG `FlowDiagram`: nodes pop in,
edges draw themselves, pulses travel along them, hovering a node highlights its links, and the steps can be played or
stepped through. Mermaid diagrams get the same animation after they render. `@xyflow/react` and `GraphCanvas` are gone.
Every animation is skipped when the reader has turned on reduced motion. Elements that GSAP animates stay mounted (their
visibility is toggled), because GSAP looks them up when the timeline is built.

### D23. Database (CSM 297) course
This course follows the CSM 297 outline and the lecture notes: introduction, concepts and architecture, the ER model,
the relational model, and SQL (15 lessons). It has interactive labs: an ER diagram you can drag and step through, a
three-schema simulator, a file-versus-database simulator, a tier-architecture simulator, a constraint lab, and a SQL
playground. The playground uses a small tested interpreter (`lib/database/miniSql.ts`) that supports DDL, DML and
GRANT/REVOKE/DENY. Practice has two parts. First, the 2026 midsem: its 38 fill-in-the-blank questions were rebuilt from
photos and their answers checked against the notes; the answers typed on the photos are wrong on Q2 and Q3. Second,
worked versions of the Hospital and Manufacturing ER assignments. The student name in the photos' watermark is left out.
The course comes first in the list because it is this semester's course.

### D24. Link-preview (share) images
WhatsApp and similar apps showed a bare link, because the site had no `og:image` and `metadataBase` fell back to
localhost. `lib/siteUrl.ts` now finds the deployed URL in this order: `NEXT_PUBLIC_SITE_URL`, then the Vercel production
URL, then the Vercel deployment URL. `next/og` renders a 1200×630 card for the site and one for each course, in that
course's tint and icon. They are generated when the site is built. Following the branding rule, the cards don't show
"astrolab". The share description is the course tagline plus a short cut of the description.

### D25. Open-Source Operating Systems (CSM 255) course
This course follows the CSM 255 outline, the Lesson 1, 2 and 4 slides and the Linux commands reference guide: 9 modules
and 27 lessons, from open-source philosophy to Bash scripting and containers. The slides stop at week 4, so the later
weeks are written from the outline's topics and textbooks. The labs run in a practice Ubuntu terminal, a pure
simulator (`lib/linux/shell.ts`, covered by unit tests). It has a virtual filesystem that checks permissions, including
the sticky bit and SGID. It handles users, groups, sudo and su (new group membership needs a new login, as on Ubuntu),
pipes, redirection, globbing, brace expansion and substitution. MDX can't pass functions to client components, so each
lab's tasks and checks are presets in `lib/linux/labs.ts`, chosen by name. Other interactives: an architecture stack, an
FHS tree, a glob tester, a pipeline visualiser, field decoders (passwd, shadow, group, ls -l, fstab), a permission
calculator, a process and signal simulator, and an Open Source Definition checker. The past questions are the 27
readable ones from four photos of older Linux papers that were mixed into the electronics PDF. The questions that were
unreadable are listed on the page.

### D26. CSM 255 practice room

`/courses/open-source-os/practice/practice-room` puts the exam syllabus in one place, in four parts. **Terminal
missions** (`lib/linux/practiceRoom.ts`) are 15 task lists for the practice terminal that use every command in the
slides with its options, checked from the shell's history and state. The shell gained a process table, job control,
signals, `nice`, `apt`, `df`/`du`, `!!`, a small nano editor, and keyboard-shortcut tracking (`lib/linux/system.ts`,
`components/linux/NanoEditor.tsx`). **Exam drills** (`lib/linux/drills.ts`) are 165 multiple-choice and
fill-in-the-blank questions in the lecturer's style, including the adduser-vs-useradd example from the exam guide. A
**shortcut trainer** (`lib/linux/shortcuts.ts`) covers standard Ubuntu 24.04 shortcuts only: the lecturer's own Keyboard
Shortcuts deck was not provided, and the page says so. A **coverage map** (`lib/linux/roomCoverage.ts`) links 240
concepts to where each is practised. Progress is kept in localStorage. Unit tests play a worked solution through every
mission, and check that no task ticks before anything is typed and that every concept has a source.

### D27. Database diagrams built for their lesson

The database lessons used the generic `<Graph>` flow diagram five times and Mermaid twice. The flow layout implied a
sequence where there was none (the four jobs of a DBMS), its per-node buttons only moved a highlight, and the boxes were
too small to read. Each is now a component made for its point, using the course's own UNIVERSITY and COMPANY examples:
`DbmsJobsDiagram` (who does what, with the SQL), `DataModelLevels` (one student as ER, table and stored bytes),
`DatabaseStates` (empty → initial → current, with a refused invalid change), `DesignPhases` (one requirement followed
through four phases), `ManagesRelationship` (Chen notation and the relationship set), `TierLayers` (layers vs tiers) and
`CompanySchema` (the relational schema with foreign-key arrows). The ER explorer gained a full-screen view, scrolls to each
build step, and its legend now reveals shapes that are not built yet. `<Graph>` stays for the other courses.

### D28. `<Graph>` removed
The last five `<Graph>` diagrams had the same problems as the database ones (D27). Five boxes in a row shrank to about
6px text in the lesson column and less on mobile. The Zener regulator was a circuit drawn as a flowchart with no ground.
Two lines in the Throwable tree ran through another box. The per-node buttons only moved a highlight. Each is now made for
its lesson. `ZenerRegulator` draws the circuit, with sliders for V_in, R₁ and the load; it shows I = I_Z + I_L and warns
when the Zener drops below 5 mA. `PowerSupplyStages` shows the waveform after each stage. `ThrowableTree` is an indented
class tree; picking a class lists every `catch` that catches it. `CompileRunDiagram` follows `javac` then `java`; a
missing semicolon means no `Hello.class`, and one `.class` runs on three JVMs. The doping diagram is now an n-type vs
p-type table. `Graph` and `FlowDiagram` are deleted; Mermaid and `StepControls` stay.

### D28. CSM 297 practice room

`/courses/database/practice/practice-room` gathers every kind of practice the course needs. **Exam drills**
(`lib/database/practiceRoom.ts`) are 77 new multiple-choice and fill-in-the-blank questions plus the 38 questions of the
2026 midsem. **SQL missions** (DDL, ALTER/DROP, DML, breaking constraints, DCL) run against the in-browser engine
(`lib/database/miniSql.ts`) and tick their tasks from the resulting database and error messages. **ER modelling** is a
guided builder (`components/database/ERBuilder.tsx`, logic in `lib/database/erBuilder.ts`): learners drag parts onto a
canvas, choose each Chen shape, connect them and set cardinality and participation, and "Check" explains every
difference from the model answer, accepting either participation where the requirements allow both. The **Hospital** and
**Manufacturing** assignments are extra modules with the build-it-yourself mode, the finished diagram with every decision
explained, and the decisions quiz; Manufacturing gained its own model diagram. The old ER assignments URL redirects into
the room. Unit tests solve every model diagram and every SQL mission, and check that each of the 72 concepts can be
practised somewhere.

### D29. Share images on every page

Lesson pages had no `og:image`. `lessonMetadata` set its own `openGraph`, and in Next.js that replaces the parent's
whole `openGraph` (image, site name and locale included). Lessons also sit outside the folder of the course's
`opengraph-image`. Practice pages inherited the site card and the site title. Now `app/og/[course]/[...rest]/route.tsx`
renders a static 1200×630 card for every lesson and one "Practice" card per course. `lib/share.ts` builds complete
`openGraph` and `twitter` metadata, used by `lessonMetadata` and by a small `layout.tsx` in each course's `practice`
folder. Maths symbols the card font lacks are spelled out. An e2e test checks that lesson and practice pages have an image
that loads.
