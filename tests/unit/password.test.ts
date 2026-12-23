import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";

describe("password hashing & verification", () => {
  it("hashes with unique random salts and verifies accurately", async () => {
    const pw = "CtrlHell#2026";
    const h1 = await hashPassword(pw);
    const h2 = await hashPassword(pw);

    expect(h1).not.toBe(h2);
    expect(h1.startsWith("scrypt$16384$8$1$")).toBe(true);
    await expect(verifyPassword(pw, h1)).resolves.toBe(true);
    await expect(verifyPassword(pw, h2)).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", h1)).resolves.toBe(false);
  });

  it("rejects null, empty, or malformed digests safely", async () => {
    await expect(verifyPassword("anything", null)).resolves.toBe(false);
    await expect(verifyPassword("anything", "")).resolves.toBe(false);
    await expect(verifyPassword("anything", "bcrypt$bad$format")).resolves.toBe(
      false,
    );
  });
});
