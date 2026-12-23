import { describe, expect, it } from "vitest";
import { UserRole } from "@prisma/client";
import { canViewProfile, hasMinimumRole } from "@/lib/rbac-policy";

describe("RBAC and profile visibility", () => {
  it("enforces role hierarchy accurately", () => {
    expect(hasMinimumRole(UserRole.USER, UserRole.USER)).toBe(true);
    expect(hasMinimumRole(UserRole.USER, UserRole.MODERATOR)).toBe(false);
    expect(hasMinimumRole(UserRole.MODERATOR, UserRole.USER)).toBe(true);
    expect(hasMinimumRole(UserRole.MODERATOR, UserRole.ADMIN)).toBe(false);
    expect(hasMinimumRole(UserRole.ADMIN, UserRole.ADMIN)).toBe(true);
    expect(hasMinimumRole(null, UserRole.USER)).toBe(false);
  });

  it("protects private profiles from unauthorized viewers", () => {
    const publicUser = { id: "u1", isProfilePublic: true };
    const privateUser = { id: "u1", isProfilePublic: false };

    expect(canViewProfile(publicUser, null)).toBe(true);
    expect(canViewProfile(privateUser, null)).toBe(false);
    expect(
      canViewProfile(privateUser, { id: "u2", role: UserRole.USER }),
    ).toBe(false);
    expect(
      canViewProfile(privateUser, { id: "u2", role: UserRole.MODERATOR }),
    ).toBe(false);
    expect(
      canViewProfile(privateUser, { id: "u1", role: UserRole.USER }),
    ).toBe(true);
    expect(
      canViewProfile(privateUser, { id: "admin1", role: UserRole.ADMIN }),
    ).toBe(true);
  });
});
