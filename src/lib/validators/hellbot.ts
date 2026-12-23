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

export const hellbotAssistSchema = z.object({
  mode: z.enum([
    "explain_error",
    "detect_bugs",
    "progressive_hint",
    "explain_line_by_line",
    "optimize",
    "complexity",
    "generate_tests",
    "explain_failed_test",
    "interview_coach",
    "free_chat",
  ]),
  assistantLanguage: z.enum(["ENGLISH", "HINGLISH"]).optional(),
  programmingLanguage: languageEnum,
  code: z.string().min(1, "Source code is required for HellBot analysis.").max(65536),
  problemSlug: z.string().trim().max(120).optional().nullable(),
  userMessage: z.string().trim().max(4000).optional(),
  hintLevel: z.number().int().min(1).max(3).optional(),
  executionContext: z
    .object({
      verdict: z.string().max(64).optional().nullable(),
      compileOutput: z.string().max(12000).optional().nullable(),
      runtimeError: z.string().max(12000).optional().nullable(),
      stderr: z.string().max(12000).optional().nullable(),
      failedCase: z
        .object({
          input: z.string().max(8000),
          expectedOutput: z.string().max(8000).optional().nullable(),
          actualOutput: z.string().max(8000).optional().nullable(),
        })
        .optional()
        .nullable(),
    })
    .optional()
    .nullable(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(6000),
      }),
    )
    .max(12)
    .optional(),
});
