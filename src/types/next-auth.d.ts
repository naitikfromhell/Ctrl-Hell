import type { DefaultSession } from "next-auth";
import type { UserRole } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      username: string | null;
      role: UserRole;
      isBanned: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    username?: string | null;
    role?: UserRole;
    isBanned?: boolean;
  }
}
