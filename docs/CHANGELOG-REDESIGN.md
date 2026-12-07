# Redesign changelog (`redesign/dashboard-ui`)

Built on top of `restructure/cs2`. Every change is a separate commit on this branch, so any of them can be undone
with `git revert <commit>`; the whole redesign can be dropped by not merging the branch.

## What changed

| Area | Change | Files |
| --- | --- | --- |
| Brand | New route logo (mark and wordmark) and favicon; the old `</>` icon is gone | `components/brand/Logo.tsx`, `app/icon.svg`, `public/logo*.svg` |
| Design tokens | Warm paper palette, indigo action colour, yellow highlight, per-course tints, larger radii, light and dark values | `app/globals.css`, `app/layout.tsx` |
| App shell | Icon rail on desktop; header with search and theme toggle; reading progress clears the rail | `components/layout/AppRail.tsx`, `SiteHeader.tsx`, `app/(site)/layout.tsx`, `ReadingProgress.tsx` |
| Home | Study dashboard: continue banner, totals, filterable course cards, this week, up next, practice; "How it works" and FAQ kept underneath | `app/(site)/page.tsx`, `components/dashboard/Dashboard.tsx`, `lib/dashboard.ts` |
| Progress | Remembers the lesson opened last (`lastLesson`); older saved progress still loads | `lib/progress.ts` |
| Course cards | Tinted icon tile and code chip; take a small data object so the manifest isn't sent to the browser | `components/course/CourseCard.tsx`, `lib/content/courseCards.ts` |
| Course page | Header card with the course tint and at-a-glance counts | `app/(site)/courses/[course]/page.tsx` |

## Checks

- Lint and type-check: no errors.
- Unit tests: 28 passed (10 new, for the dashboard helpers).
- End-to-end: 18 passed (desktop and mobile), including a new dashboard test.
- No page scrolls sideways at 360, 768 or 1024 px (home, courses, a course, two lessons, search).
