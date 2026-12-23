import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import type { UserRole } from "@prisma/client";

export interface OAuthProviderStatus {
  google: boolean;
  github: boolean;
}

export function getOAuthProviderStatus(): OAuthProviderStatus {
  return {
    google: Boolean(
      process.env.AUTH_GOOGLE_ID?.trim() &&
        process.env.AUTH_GOOGLE_SECRET?.trim(),
    ),
    github: Boolean(
      process.env.AUTH_GITHUB_ID?.trim() &&
        process.env.AUTH_GITHUB_SECRET?.trim(),
    ),
  };
}

function buildOAuthProviders(): NextAuthConfig["providers"] {
  const status = getOAuthProviderStatus();
  const providers: NextAuthConfig["providers"] = [];

  if (status.google) {
    providers.push(
      Google({
        clientId: process.env.AUTH_GOOGLE_ID!,
        clientSecret: process.env.AUTH_GOOGLE_SECRET!,
        allowDangerousEmailAccountLinking: false,
      }),
    );
  }

  if (status.github) {
    providers.push(
      GitHub({
        clientId: process.env.AUTH_GITHUB_ID!,
        clientSecret: process.env.AUTH_GITHUB_SECRET!,
        allowDangerousEmailAccountLinking: false,
      }),
    );
  }

  return providers;
}

/**
 * Edge/Proxy-safe Auth.js configuration (without Prisma/Node crypto imports).
 */
export const authConfig: NextAuthConfig = {
  providers: buildOAuthProviders(),
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.username = user.username ?? null;
        token.role = (user.role ?? "USER") as UserRole;
        token.isBanned = Boolean(user.isBanned);
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.sub as string) ?? "";
        session.user.username =
          (token.username as string | null | undefined) ?? null;
        session.user.role = ((token.role as UserRole | undefined) ??
          "USER") as UserRole;
        session.user.isBanned = Boolean(token.isBanned);
      }
      return session;
    },
  },
};
