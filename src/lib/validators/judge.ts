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

export const problemRunSchema = z.object({
  language: languageEnum,
  code: z.string().min(1, "Source code cannot be empty.").max(65536, "Source code exceeds 64KB limit."),
  useCustomInput: z.boolean().default(false),
  customStdin: z.string().max(65536, "Custom input exceeds 64KB limit.").optional().default(""),
});

export const problemSubmitSchema = z.object({
  language: languageEnum,
  code: z.string().min(1, "Source code cannot be empty.").max(65536, "Source code exceeds 64KB limit."),
  contestSlug: z.string().trim().min(1).max(120).optional(),
});

export const saveDraftSchema = z.object({
  language: languageEnum,
  code: z.string().max(65536, "Source code exceeds 64KB limit."),
});
