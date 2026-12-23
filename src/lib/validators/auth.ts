import { z } from "zod";

export const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "api",
  "auth",
  "contest",
  "contests",
  "dashboard",
  "design-system",
  "docs",
  "health",
  "hellbot",
  "login",
  "logout",
  "moderator",
  "null",
  "problem",
  "problems",
  "profile",
  "register",
  "roadmap",
  "roadmaps",
  "root",
  "settings",
  "signup",
  "support",
  "system",
  "u",
  "undefined",
  "user",
]);

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters.")
  .max(24, "Username cannot exceed 24 characters.")
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    "Username may only contain letters, numbers, underscores, and hyphens.",
  )
  .transform((val) => val.toLowerCase())
  .refine(
    (val) => !RESERVED_USERNAMES.has(val),
    "This username is reserved by the platform.",
  );

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password cannot exceed 128 characters.")
  .regex(/[a-zA-Z]/, "Password must contain at least one letter.")
  .regex(/[0-9]/, "Password must contain at least one number.");

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(60, "Display name cannot exceed 60 characters."),
  username: usernameSchema,
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(254, "Email address is too long.")
    .transform((val) => val.toLowerCase()),
  password: passwordSchema,
});

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Enter your email or username.")
    .max(254, "Identifier is too long.")
    .transform((val) => val.toLowerCase()),
  password: z.string().min(1, "Password is required.").max(128),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
