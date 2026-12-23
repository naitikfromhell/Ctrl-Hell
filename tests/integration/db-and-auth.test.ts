import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { checkRateLimit } from "@/lib/rate-limit";
import { hashPassword, verifyPassword } from "@/lib/password";

describe("Phase 1 database, Redis & auth persistence integration", () => {
  const testEmail = `test_${Date.now()}@ctrlhell.dev`;
  const testUsername = `test_coder_${Date.now().toString(36)}`;
  const rateKey = `test-rl-${Date.now()}`;

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: testEmail },
    });
    if (redis.status === "ready") {
      await redis.del(`rl:${rateKey}`);
    }
    await prisma.$disconnect();
    redis.disconnect();
  });

  it("connects to PostgreSQL and verifies seeded ranks, achievements, and baseline admin", async () => {
    const [ranks, achievements, admin] = await Promise.all([
      prisma.hellRankDefinition.findMany({ orderBy: { level: "asc" } }),
      prisma.achievement.findMany(),
      prisma.user.findUnique({
        where: { email: process.env.SEED_ADMIN_EMAIL || "admin@ctrlhell.dev" },
      }),
    ]);

    expect(ranks).toHaveLength(8);
    expect(ranks[0].name).toBe("Rookie");
    expect(ranks[7].name).toBe("Final Boss");
    expect(achievements.length).toBeGreaterThanOrEqual(8);
    expect(admin).not.toBeNull();
    expect(admin?.role).toBe("ADMIN");
  });

  it("connects to Redis and enforces atomic rate limiting", async () => {
    if (redis.status === "wait") {
      await redis.connect();
    }
    const pong = await redis.ping();
    expect(pong).toBe("PONG");

    const r1 = await checkRateLimit(rateKey, 2, 10000);
    const r2 = await checkRateLimit(rateKey, 2, 10000);
    const r3 = await checkRateLimit(rateKey, 2, 10000);

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);
  });

  it("persists user, preferences, password verification, and privacy toggle", async () => {
    const passwordHash = await hashPassword("PhaseOnePass1");
    const created = await prisma.user.create({
      data: {
        name: "Integration Tester",
        username: testUsername,
        email: testEmail,
        passwordHash,
        isProfilePublic: false,
        preferences: {
          create: {
            theme: "LIGHT",
            preferredLanguage: "RUST",
            editorFontSize: 15,
            editorTabSize: 4,
          },
        },
      },
      include: { preferences: true },
    });

    expect(created.username).toBe(testUsername);
    expect(created.isProfilePublic).toBe(false);
    expect(created.preferences?.preferredLanguage).toBe("RUST");
    await expect(
      verifyPassword("PhaseOnePass1", created.passwordHash),
    ).resolves.toBe(true);
  });
});
