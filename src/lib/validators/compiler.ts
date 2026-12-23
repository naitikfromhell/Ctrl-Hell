import { z } from "zod";

export const safeFilenameSchema = z
  .string()
  .trim()
  .min(1, "Filename is required.")
  .max(64, "Filename is too long.")
  .regex(
    /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/,
    "Filename may only contain letters, numbers, dots, underscores, and hyphens.",
  )
  .refine((name) => !name.includes(".."), "Invalid relative path segment.");

export const compilerFileSchema = z.object({
  name: safeFilenameSchema,
  content: z.string().max(65536, "File exceeds 64KB limit."),
});

export const compilerRunSchema = z
  .object({
    language: z.enum([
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
    ]),
    files: z
      .array(compilerFileSchema)
      .min(1, "At least one source file is required.")
      .max(10, "Maximum 10 files allowed per execution."),
    entryFile: safeFilenameSchema,
    stdin: z.string().max(65536, "Standard input exceeds 64KB.").default(""),
    timeoutMs: z.number().int().min(500).max(10000).default(2500),
  })
  .superRefine((data, ctx) => {
    const names = new Set<string>();
    let totalBytes = 0;
    for (const file of data.files) {
      if (names.has(file.name)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate filename: ${file.name}`,
        });
      }
      names.add(file.name);
      totalBytes += file.content.length;
    }

    if (!names.has(data.entryFile)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Entry file "${data.entryFile}" must exist in files.`,
      });
    }

    if (totalBytes > 102400) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Total workspace size exceeds 100KB.",
      });
    }
  });

export type CompilerRunInput = z.infer<typeof compilerRunSchema>;
