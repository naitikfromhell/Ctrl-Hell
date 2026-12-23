import { UserRole } from "@prisma/client";

const ROLE_WEIGHT: Record<UserRole, number> = {
  USER: 1,
  MODERATOR: 2,
  ADMIN: 3,
};

export function hasMinimumRole(
  role: UserRole | undefined | null,
  requiredRole: UserRole,
): boolean {
  if (!role) return false;
  return ROLE_WEIGHT[role] >= ROLE_WEIGHT[requiredRole];
}

export function canViewProfile(
  target: { id: string; isProfilePublic: boolean },
  viewer?: { id: string; role: UserRole } | null,
): boolean {
  if (target.isProfilePublic) return true;
  if (!viewer) return false;
  return viewer.id === target.id || viewer.role === UserRole.ADMIN;
}
