#!/usr/bin/env node
// Reads every course.json and lesson .mdx under content/courses, validates the
// metadata, and writes the generated files the app reads at build time:
//   content/generated/manifest.json      courses → modules → lessons (ordered)
//   public/search-index.json             documents for the client-side search
//   app/(site)/(lessons)/courses/…/page.tsx  one tiny route file per lesson
// Run automatically before `dev`, `build` and `test` (see package.json).
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";
import { courseSchema, lessonSchema } from "../lib/content/schema.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const coursesDir = path.join(root, "content", "courses");
const errors = [];

function fail(file, message) {
  errors.push(`${path.relative(root, file)}: ${message}`);
}

function formatZod(error) {
  return error.issues.map((i) => `${i.path.join(".") || "(root)"} ${i.message}`).join("; ");
}

// Headings come from markdown "## Title" lines and from <Activity title="…"> /
// <Section title="…"> components, both of which render an anchored heading.
function extractHeadings(body) {
  const slugger = new GithubSlugger();
  const headings = [];
  let inFence = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (inFence) continue;
    const md = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
    if (md) {
      const text = md[2].replace(/[*_`]/g, "").trim();
      headings.push({ depth: md[1].length, text, id: slugger.slug(text) });
    }
  }
  return headings;
}

function decodeEntities(text) {
  const named = { rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", apos: "'", quot: '"', amp: "&", hellip: "…", mdash: "—", ndash: "–", lt: "<", gt: ">" };
  return text.replace(/&([a-z]+);/g, (m, name) => named[name] ?? m);
}

function extractActivityTitles(source) {
  const slugger = new GithubSlugger();
  return [...source.matchAll(/<ActivityTitle>\s*([\s\S]*?)\s*<\/ActivityTitle>/g)].map((m) => {
    const text = decodeEntities(m[1].replace(/<[^>]*>/g, "").replace(/\{"\s*"\}/g, " ")).replace(/\s+/g, " ").trim();
    return { depth: 2, text, id: slugger.slug(text) };
  });
}

function plainText(body) {
  return body
    .replace(/^\s*(import|export)\s.*$/gm, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\{[^{}]*\}/g, " ")
    .replace(/[#*_`>|$\\]/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const courses = [];
const searchDocs = [];

for (const courseSlug of fs.readdirSync(coursesDir).sort()) {
  const courseDir = path.join(coursesDir, courseSlug);
  if (!fs.statSync(courseDir).isDirectory()) continue;
  const courseFile = path.join(courseDir, "course.json");
  if (!fs.existsSync(courseFile)) {
    fail(courseDir, "missing course.json");
    continue;
  }
  const parsedCourse = courseSchema.safeParse(JSON.parse(fs.readFileSync(courseFile, "utf8")));
  if (!parsedCourse.success) {
    fail(courseFile, formatZod(parsedCourse.error));
    continue;
  }
  const course = parsedCourse.data;
  if (course.slug !== courseSlug) fail(courseFile, `slug "${course.slug}" must match folder "${courseSlug}"`);

  const modules = course.modules.map((m, index) => ({ ...m, order: index, lessons: [] }));

  for (const mod of modules) {
    const moduleDir = path.join(courseDir, mod.slug);
    if (!fs.existsSync(moduleDir)) continue; // a declared module may have no lessons yet
    for (const file of fs.readdirSync(moduleDir).filter((f) => f.endsWith(".mdx")).sort()) {
      const full = path.join(moduleDir, file);
      const { data, content } = matter(fs.readFileSync(full, "utf8"));
      const parsed = lessonSchema.safeParse(data);
      if (!parsed.success) {
        fail(full, formatZod(parsed.error));
        continue;
      }
      const lesson = parsed.data;
      if (lesson.slug !== file.replace(/\.mdx$/, "")) fail(full, `slug "${lesson.slug}" must match the file name`);
      if (lesson.course !== courseSlug) fail(full, `course "${lesson.course}" must match folder "${courseSlug}"`);
      if (lesson.module !== mod.slug) fail(full, `module "${lesson.module}" must match folder "${mod.slug}"`);
      // Lessons migrated from CS1 keep their body in a sibling .body.tsx file;
      // its <ActivityTitle> headings are part of the table of contents too.
      const bodyFile = full.replace(/.mdx$/, ".body.tsx");
      const bodySource = fs.existsSync(bodyFile) ? fs.readFileSync(bodyFile, "utf8") : "";
      const headings = [...extractHeadings(content), ...extractActivityTitles(bodySource)];
      mod.lessons.push({
        ...lesson,
        id: `${courseSlug}/${mod.slug}/${lesson.slug}`,
        href: `/courses/${courseSlug}/${mod.slug}/${lesson.slug}`,
        headings,
      });
      searchDocs.push({
        id: `${courseSlug}/${mod.slug}/${lesson.slug}`,
        href: `/courses/${courseSlug}/${mod.slug}/${lesson.slug}`,
        title: lesson.title,
        summary: lesson.summary,
        course: course.title,
        module: mod.title,
        tags: lesson.tags.join(" "),
        headings: headings.map((h) => h.text).join(" "),
        text: plainText(content + " " + bodySource.replace(/^[\s\S]*?export default function/m, "")).slice(0, 4000),
      });
    }
    mod.lessons.sort((a, b) => a.order - b.order);
    const orders = mod.lessons.map((l) => l.order);
    if (new Set(orders).size !== orders.length) fail(moduleDir, `duplicate "order" values: ${orders.join(", ")}`);
  }

  for (const entry of fs.readdirSync(courseDir)) {
    const full = path.join(courseDir, entry);
    if (fs.statSync(full).isDirectory() && !modules.some((m) => m.slug === entry)) {
      fail(full, `folder is not listed in ${courseSlug}/course.json modules`);
    }
  }

  courses.push({ ...course, modules });
}

courses.sort((a, b) => a.order - b.order);

// Cross-checks that need every lesson loaded.
const allIds = new Set(courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => l.id))));
const legacySeen = new Map();
for (const c of courses)
  for (const m of c.modules)
    for (const l of m.lessons) {
      for (const p of l.prerequisites) if (!allIds.has(p)) errors.push(`${l.id}: unknown prerequisite "${p}"`);
      for (const legacy of l.legacyIds) {
        const key = `${c.slug}#${legacy}`;
        if (legacySeen.has(key)) errors.push(`${l.id}: legacy id "${legacy}" already used by ${legacySeen.get(key)}`);
        legacySeen.set(key, l.id);
      }
    }

if (errors.length) {
  console.error(`\n✖ Content validation failed (${errors.length} problem${errors.length > 1 ? "s" : ""}):`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}

const generatedDir = path.join(root, "content", "generated");
fs.mkdirSync(generatedDir, { recursive: true });
fs.writeFileSync(path.join(generatedDir, "manifest.json"), JSON.stringify({ courses }, null, 2) + "\n");
fs.writeFileSync(path.join(root, "public", "search-index.json"), JSON.stringify(searchDocs));

// One small route file per lesson. Importing each MDX file statically (rather
// than through one dynamic [lesson] route) lets the bundler give every lesson
// its own JavaScript, so a lesson never downloads another lesson's simulators.
const routesDir = path.join(root, "app", "(site)", "(lessons)");
fs.rmSync(routesDir, { recursive: true, force: true });
for (const c of courses)
  for (const m of c.modules)
    for (const l of m.lessons) {
      const dir = path.join(routesDir, "courses", c.slug, m.slug, l.slug);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, "page.tsx"),
        `// GENERATED by scripts/build-content.mjs from content/courses/${l.id}.mdx — do not edit.
import Content from "@/content/courses/${l.id}.mdx";
import LessonPage, { lessonMetadata } from "@/components/lesson/LessonPage";

export const metadata = lessonMetadata("${l.id}");

export default function Page() {
  return <LessonPage id="${l.id}" Content={Content} />;
}
`
      );
    }

const lessonCount = allIds.size;
console.log(`✓ Content OK: ${courses.length} courses, ${lessonCount} lessons`);
