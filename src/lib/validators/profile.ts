import { z } from "zod";
import { passwordSchema, usernameSchema } from "./auth";

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(60, "Display name cannot exceed 60 characters."),
  username: usernameSchema,
  bio: z
    .string()
    .trim()
    .max(500, "Bio cannot exceed 500 characters.")
    .optional()
    .default(""),
  location: z
    .string()
    .trim()
    .max(80, "Location cannot exceed 80 characters.")
    .optional()
    .default(""),
  websiteUrl: z
    .string()
    .trim()
    .max(200, "Website URL is too long.")
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      "Website URL must start with http:// or https://",
    )
    .optional()
    .default(""),
  githubHandle: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9-]{0,39}$/,
      "GitHub handle may only contain letters, numbers, and hyphens.",
    )
    .optional()
    .default(""),
  isProfilePublic: z.boolean(),
});

export const updatePreferencesSchema = z.object({
  theme: z.enum(["DARK", "LIGHT", "SYSTEM"]),
  preferredLanguage: z.enum([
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
  editorFontSize: z.number().int().min(11).max(24),
  editorTabSize: z.union([z.literal(2), z.literal(4)]),
  editorKeybinding: z.enum(["STANDARD", "VIM", "EMACS"]),
  hellbotLanguage: z.enum(["ENGLISH", "HINGLISH"]),
  emailNotifications: z.boolean(),
  practiceReminderTime: z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Use HH:MM 24-hour format.")
    .or(z.literal(""))
    .optional()
    .default(""),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().max(128).optional().default(""),
  newPassword: passwordSchema,
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
