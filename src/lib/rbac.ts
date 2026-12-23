import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "./auth";
import { canViewProfile, hasMinimumRole } from "./rbac-policy";

export { canViewProfile, hasMinimumRole };

export interface AuthenticatedActor {
  id: string;
  email: string;
  name: string | null;
  username: string | null;
  role: UserRole;
  isBanned: boolean;
}

export async function getCurrentActor(): Promise<AuthenticatedActor | null> {
  const session = await auth();
  if (!session?.user?.id || session.user.isBanned) {
    return null;
  }
  return {
    id: session.user.id,
    email: session.user.email ?? "",
    name: session.user.name ?? null,
    username: session.user.username ?? null,
    role: session.user.role ?? UserRole.USER,
    isBanned: session.user.isBanned,
  };
}

export async function requireApiAuth(
  minimumRole: UserRole = UserRole.USER,
): Promise<
  | { ok: true; actor: AuthenticatedActor }
  | { ok: false; response: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  if (session.user.isBanned) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Account has been suspended." },
        { status: 403 },
      ),
    };
  }

  const role = session.user.role ?? UserRole.USER;
  if (!hasMinimumRole(role, minimumRole)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Insufficient permissions for this resource." },
        { status: 403 },
      ),
    };
  }

  return {
    ok: true,
    actor: {
      id: session.user.id,
      email: session.user.email ?? "",
      name: session.user.name ?? null,
      username: session.user.username ?? null,
      role,
      isBanned: false,
    },
  };
}
