import { describe, expect, it } from "vitest";
import { registerSchema, loginSchema } from "@/lib/validators/auth";
import {
  updatePreferencesSchema,
  updateProfileSchema,
} from "@/lib/validators/profile";

describe("auth & profile Zod validators", () => {
  it("accepts valid registration input and normalizes casing", () => {
    const result = registerSchema.safeParse({
      name: "  Ada Lovelace  ",
      username: "Ada_Zero",
      email: "ADA@CtrlHell.DEV",
      password: "Password1",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.username).toBe("ada_zero");
      expect(result.data.email).toBe("ada@ctrlhell.dev");
      expect(result.data.name).toBe("Ada Lovelace");
    }
  });

  it("rejects reserved usernames and weak passwords", () => {
    const reserved = registerSchema.safeParse({
      name: "System Admin",
      username: "admin",
      email: "user@example.com",
      password: "Password1",
    });
    expect(reserved.success).toBe(false);

    const weakPw = registerSchema.safeParse({
      name: "Coder",
      username: "valid_handle",
      email: "coder@example.com",
      password: "onlyletters",
    });
    expect(weakPw.success).toBe(false);
  });

  it("rejects unsafe javascript: URLs in profile websiteUrl", () => {
    const badProfile = updateProfileSchema.safeParse({
      name: "Tester",
      username: "tester_01",
      bio: "Hello",
      location: "Earth",
      websiteUrl: "javascript:alert(1)",
      githubHandle: "tester",
      isProfilePublic: true,
    });
    expect(badProfile.success).toBe(false);

    const goodProfile = updateProfileSchema.safeParse({
      name: "Tester",
      username: "tester_01",
      bio: "Hello",
      location: "Earth",
      websiteUrl: "https://ctrlhell.dev",
      githubHandle: "tester-dev",
      isProfilePublic: false,
    });
    expect(goodProfile.success).toBe(true);
  });

  it("validates login identifiers and editor preferences", () => {
    const login = loginSchema.safeParse({
      identifier: "Hello_User",
      password: "secret",
    });
    expect(login.success).toBe(true);
    if (login.success) {
      expect(login.data.identifier).toBe("hello_user");
    }

    const prefs = updatePreferencesSchema.safeParse({
      theme: "DARK",
      preferredLanguage: "RUST",
      editorFontSize: 16,
      editorTabSize: 4,
      editorKeybinding: "VIM",
      hellbotLanguage: "HINGLISH",
      emailNotifications: true,
      practiceReminderTime: "21:15",
    });
    expect(prefs.success).toBe(true);
  });
});
