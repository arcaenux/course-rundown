// Zod schemas for course and lesson metadata.
// Plain .mjs so both the Node build script and the TypeScript app can import it.
import { z } from "zod";

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be kebab-case (a-z, 0-9 and single hyphens)");

export const moduleSchema = z.object({
  slug,
  title: z.string().min(1),
  summary: z.string().optional(),
});

export const courseSchema = z.object({
  slug,
  title: z.string().min(1),
  code: z.string().optional(), // e.g. "CSM 251"
  tagline: z.string().min(1),
  description: z.string().min(1),
  order: z.number().int(),
  icon: z.enum(["cpp", "network", "econs", "graph", "stats", "comms", "chip", "java", "database", "terminal", "matrix"]),
  modules: z.array(moduleSchema),
  practice: z
    .array(
      z.object({
        slug: z.string().regex(/^[a-z0-9/-]+$/),
        title: z.string(),
        description: z.string(),
      })
    )
    .default([]),
});

export const lessonSchema = z.object({
  title: z.string().min(1),
  slug,
  course: slug,
  module: slug,
  order: z.number().int().nonnegative(),
  summary: z.string().min(1),
  objectives: z.array(z.string().min(1)).min(1),
  estimatedMinutes: z.number().int().positive(),
  prerequisites: z.array(z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/)).default([]),
  tags: z.array(z.string()).default([]),
  sourceSlides: z.array(z.string()).default([]),
  legacyIds: z.array(z.string()).default([]),
});
