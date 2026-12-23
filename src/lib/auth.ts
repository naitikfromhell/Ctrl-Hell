import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { UserRole } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { prisma } from "./prisma";
import { authConfig } from "./auth.config";
import { loginSchema, RESERVED_USERNAMES } from "./validators/auth";
import { verifyPassword } from "./password";
import { sanitizeUsernameBase } from "./utils";
import { logger } from "./logger";
import { checkRateLimit, getClientIp } from "./rate-limit";

async function allocateUniqueUsername(seedInput: string): Promise<string> {
  const base = sanitizeUsernameBase(seedInput);
  const candidate = RESERVED_USERNAMES.has(base) ? `${base}_dev` : base;

  const existing = await prisma.user.findUnique({
    where: { username: candidate },
    select: { id: true },
  });
  if (!existing) {
    return candidate;
  }

  for (let i = 0; i < 6; i += 1) {
    const suffix = randomBytes(2).toString("hex");
    const nextCandidate = `${candidate.slice(0, 18)}_${suffix}`;
    const conflict = await prisma.user.findUnique({
      where: { username: nextCandidate },
      select: { id: true },
    });
    if (!conflict) return nextCandidate;
  }

  return `coder_${randomBytes(4).toString("hex")}`;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    ...authConfig.providers,
    Credentials({
      id: "credentials",
      name: "Email or Username",
      credentials: {
        identifier: { label: "Email or Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials, request) {
        const ipRate = await checkRateLimit(`login:source:${getClientIp(request)}`, 60, 15 * 60_000);
        if (!ipRate.allowed) return null;
        const parsed = loginSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          return null;
        }

        const { identifier, password } = parsed.data;
        const accountRate = await checkRateLimit(`login:account:${identifier.toLowerCase()}`, 10, 15 * 60_000);
        if (!accountRate.allowed) return null;
        const user = await prisma.user.findFirst({
          where: identifier.includes("@")
            ? { email: identifier }
            : { username: identifier },
        });

        if (!user || !user.passwordHash || user.isBanned ||
            (user.role === "ADMIN" && password === "ChangeMe!CtrlHell2026")) {
          return null;
        }

        const isValid = await verifyPassword(password, user.passwordHash);
        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          username: user.username,
          role: user.role,
          isBanned: user.isBanned,
        };
      },
    }),
  ],
  events: {
    async createUser({ user }) {
      if (!user.id) return;
      try {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { username: true, email: true, name: true },
        });

        const assignedUsername =
          dbUser?.username ||
          (await allocateUniqueUsername(
            dbUser?.name || dbUser?.email?.split("@")[0] || "coder",
          ));

        await prisma.user.update({
          where: { id: user.id },
          data: {
            username: assignedUsername,
            preferences: {
              connectOrCreate: {
                where: { userId: user.id },
                create: {
                  theme: "DARK",
                  preferredLanguage: "CPP20",
                  editorFontSize: 14,
                  editorTabSize: 2,
                },
              },
            },
          },
        });
      } catch (err) {
        logger.error("Failed to initialize OAuth user profile", {
          userId: user.id,
          error: err,
        });
      }
    },
  },
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user }) {
      if (!user.id) return true;
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { isBanned: true },
      });
      if (dbUser?.isBanned) {
        logger.warn("Blocked sign-in for banned user", { userId: user.id });
        return false;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.username = user.username ?? null;
        token.role = (user.role ?? "USER") as UserRole;
        token.isBanned = Boolean(user.isBanned);
        token.name = user.name ?? token.name;
        token.picture = user.image ?? token.picture;
      }

      // The database, not a previously issued JWT, is authoritative.
      if (token.sub) {
        const fresh = await prisma.user.findUnique({
          where: { id: token.sub as string },
          select: {
            username: true,
            role: true,
            isBanned: true,
            name: true,
            image: true,
          },
        });
        if (fresh) {
          token.username = fresh.username;
          token.role = fresh.role;
          token.isBanned = fresh.isBanned;
          token.name = fresh.name;
          token.picture = fresh.image;
        } else {
          token.role = "USER";
          token.isBanned = true;
        }
      }

      return token;
    },
  },
});
