import { z } from "zod";

const languageEnum = z.enum([
  "C",
  "CPP17",
  "CPP20",
  "CPP23",
  "PYTHON",
  "JAVA",
  "JAVASCRIPT",
  "TYPESCRIPT",
  "GO",
  "RUST",
]);

export const discussionCreateSchema = z.object({
  parentId: z.string().cuid().optional().nullable(),
  title: z.string().trim().max(120).optional().nullable(),
  body: z
    .string()
    .trim()
    .min(2, "Post content must be at least 2 characters.")
    .max(10000, "Post content exceeds 10,000 characters."),
  codeSnippet: z.string().max(20000).optional().nullable(),
  language: z.string().trim().max(32).optional().nullable(),
  isSolutionPost: z.boolean().optional().default(false),
});

export const noteUpsertSchema = z.object({
  id: z.string().cuid().optional(),
  title: z
    .string()
    .trim()
    .min(1, "Note title is required.")
    .max(120, "Note title too long."),
  content: z
    .string()
    .trim()
    .min(1, "Note content is required.")
    .max(20000, "Note content exceeds 20,000 characters."),
});

export const playlistCreateSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional().default(""),
  isPublic: z.boolean().optional().default(false),
  problemIds: z.array(z.string().cuid()).max(100).optional().default([]),
});

export const playlistPatchSchema = z.object({
  title: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  isPublic: z.boolean().optional(),
  addProblemId: z.string().cuid().optional(),
  removeProblemId: z.string().cuid().optional(),
});

export const customProblemSchema = z.object({
  title: z.string().trim().min(3).max(120),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  topics: z.array(z.string().trim().min(1)).min(1).max(6),
  statement: z.string().trim().min(10).max(20000),
  inputFormat: z.string().trim().min(3).max(5000),
  outputFormat: z.string().trim().min(3).max(5000),
  constraints: z.string().trim().min(3).max(5000),
  timeLimitMs: z.number().int().min(500).max(5000).default(2000),
  memoryLimitMb: z.number().int().min(64).max(512).default(256),
  testCases: z
    .array(
      z.object({
        input: z.string().max(16384),
        expectedOutput: z.string().max(16384),
        isPublic: z.boolean().default(true),
        explanation: z.string().max(1000).optional(),
      }),
    )
    .min(1, "At least one test case is required.")
    .max(20),
});

export const adminProblemSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens."),
  title: z.string().trim().min(3).max(140),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  topics: z.array(z.string().trim().min(1)).min(1).max(8),
  statement: z.string().trim().min(10).max(30000),
  inputFormat: z.string().trim().min(2).max(10000),
  outputFormat: z.string().trim().min(2).max(10000),
  constraints: z.string().trim().min(2).max(10000),
  editorial: z.string().trim().min(5).max(30000),
  referenceSolution: z.string().min(5).max(65536),
  referenceLanguage: languageEnum,
  timeComplexity: z.string().trim().min(2).max(80),
  spaceComplexity: z.string().trim().min(2).max(80),
  timeLimitMs: z.number().int().min(500).max(10000).default(2000),
  memoryLimitMb: z.number().int().min(64).max(512).default(256),
  xpReward: z.number().int().min(10).max(1000).default(50),
  isPublished: z.boolean().default(false),
  examples: z
    .array(
      z.object({
        input: z.string(),
        output: z.string(),
        explanation: z.string(),
      }),
    )
    .min(1)
    .max(5),
  hints: z.array(z.string().trim().min(1)).max(5).default([]),
  testCases: z
    .array(
      z.object({
        input: z.string(),
        expectedOutput: z.string(),
        isPublic: z.boolean(),
        explanation: z.string().optional().nullable(),
      }),
    )
    .min(1),
});

export const adminContestSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens."),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(5).max(10000),
  rules: z.string().trim().min(5).max(10000),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  isRated: z.boolean().default(true),
  penaltyMinutes: z.number().int().min(0).max(60).default(10),
  isPublished: z.boolean().default(true),
  problems: z
    .array(
      z.object({
        problemSlug: z.string().trim().min(1),
        orderLabel: z.string().trim().min(1).max(6),
        points: z.number().int().min(10).max(5000),
      }),
    )
    .min(1)
    .max(12),
});

export const adminAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(140),
  body: z.string().trim().min(3).max(2000),
  severity: z.enum(["INFO", "WARNING", "CONTEST", "CRITICAL"]).default("INFO"),
  isActive: z.boolean().default(true),
});

export const adminUserPatchSchema = z.object({
  role: z.enum(["USER", "MODERATOR", "ADMIN"]).optional(),
  isBanned: z.boolean().optional(),
});

export const adminFlaggedActionSchema = z.object({
  action: z.enum(["CLEAR", "DISQUALIFY"]),
});
