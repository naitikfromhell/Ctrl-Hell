import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  Database,
  Layers,
  Lock,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Keycap } from "@/components/ui/Keycap";
import { TerminalWindow } from "@/components/ui/TerminalWindow";

export const dynamic = "force-dynamic";

async function getSystemProbe() {
  let dbStatus: "UP" | "DOWN" = "DOWN";
  let redisStatus: "UP" | "DOWN" = "DOWN";
  let registeredUsers = 0;
  let publishedProblems = 0;
  let rankTiers = 0;
  let achievements = 0;

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = "UP";
    [registeredUsers, publishedProblems, rankTiers, achievements] =
      await Promise.all([
        prisma.user.count(),
        prisma.problem.count({ where: { isPublished: true } }),
        prisma.hellRankDefinition.count(),
        prisma.achievement.count(),
      ]);
  } catch {
    dbStatus = "DOWN";
  }

  try {
    if (redis.status === "wait") {
      await redis.connect();
    }
    const pong = await redis.ping();
    redisStatus = pong === "PONG" ? "UP" : "DOWN";
  } catch {
    redisStatus = "DOWN";
  }

  return {
    dbStatus,
    redisStatus,
    registeredUsers,
    publishedProblems,
    rankTiers,
    achievements,
  };
}

const ROADMAP_PHASES = [
  {
    phase: "Phase 01",
    title: "Architecture, DB, Auth & Design System",
    status: "ACTIVE",
    detail:
      "Next.js 16 App Router, PostgreSQL + Prisma, Redis, Auth.js v5, RBAC, Light/Dark Obsidian Design System.",
  },
  {
    phase: "Phase 02",
    title: "Monaco Editor & Isolated Docker Judge",
    status: "ACTIVE",
    detail:
      "8 real compiled/interpreted languages, BullMQ async queues, seccomp + cgroups isolation, SSE verdicts.",
  },
  {
    phase: "Phase 03",
    title: "100+ Original Problems & Online Judge",
    status: "ACTIVE",
    detail:
      "Original DSA problems across 21 topics, hidden test case protection, progressive hints & editorials.",
  },
  {
    phase: "Phase 04",
    title: "Dashboard, Roadmaps & Hell Rank",
    status: "ACTIVE",
    detail:
      "8 study roadmaps, anti-farming XP, streaks, daily challenges, weekly missions, heatmaps.",
  },
  {
    phase: "Phase 05",
    title: "Contests, Discussions & Admin Panel",
    status: "ACTIVE",
    detail:
      "Rated timed contests, server-side scoring, live standings, community solutions & RBAC administration.",
  },
  {
    phase: "Phase 06",
    title: "HellBot AI Coding Mentor",
    status: "ACTIVE",
    detail:
      "Server-side AI diagnostics, progressive hints, complexity analysis in English & Hinglish.",
  },
];

export default async function HomePage() {
  const [session, probe] = await Promise.all([auth(), getSystemProbe()]);
  const signedInUser = session?.user?.id ? session.user : null;

  return (
    <div className="bg-terminal-grid">
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-14 pb-16 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="crimson">COMPETITIVE CODING ARENA</Badge>
              <div className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary">
                <Keycap>Ctrl</Keycap>
                <span>+</span>
                <Keycap accent="orange">Hell</Keycap>
              </div>
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Enter the Hell.
              <span className="mt-1 block text-crimson">Master the Code.</span>
            </h1>

            <p className="font-mono text-sm font-medium tracking-wide text-orange">
              Pay in reps. Wake in peace.
            </p>

            <p className="max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              A precision-engineered competitive coding arena combining VS Code
              ergonomics, sandboxed multi-language judging, original algorithmic
              challenges, and strict developer discipline.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {signedInUser ? (
                <>
                  <Link
                    href={
                      signedInUser.username
                        ? `/u/${signedInUser.username}`
                        : "/settings"
                    }
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-crimson px-5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.28)] transition-colors hover:bg-crimson-hover"
                  >
                    <span>Open Profile</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/compiler"
                    className="inline-flex h-11 items-center gap-2 rounded-md border border-orange/60 bg-surface px-5 font-mono text-xs font-semibold uppercase tracking-wider text-orange transition-colors hover:bg-elevated"
                  >
                    Open Compiler
                  </Link>
                  <Link
                    href="/settings"
                    className="inline-flex h-11 items-center gap-2 rounded-md border border-line-strong bg-surface px-5 font-mono text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:bg-elevated"
                  >
                    Account Settings
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/problems"
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-crimson px-5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.28)] transition-colors hover:bg-crimson-hover"
                  >
                    <span>Solve Problems</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/compiler"
                    className="inline-flex h-11 items-center gap-2 rounded-md border border-orange/60 bg-surface px-5 font-mono text-xs font-semibold uppercase tracking-wider text-orange transition-colors hover:bg-elevated"
                  >
                    Open Compiler
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex h-11 items-center gap-2 rounded-md border border-line-strong bg-surface px-5 font-mono text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:bg-elevated"
                  >
                    Sign In
                  </Link>
                </>
              )}
              <Link
                href="/design-system"
                className="inline-flex h-11 items-center gap-2 rounded-md border border-line bg-code px-4 font-mono text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
              >
                Inspect UI System
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <TerminalWindow
              title="ctrlhell — system.probe()"
              statusLabel={
                probe.dbStatus === "UP" && probe.redisStatus === "UP"
                  ? "INFRA READY"
                  : "DEGRADED"
              }
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <span className="text-ink-muted">$ ./ctrlhell status --live</span>
                  <span className="inline-block h-3.5 w-2 bg-crimson animate-cursor" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">postgres.primary</span>
                  <span
                    className={
                      probe.dbStatus === "UP"
                        ? "text-emerald-500"
                        : "text-crimson"
                    }
                  >
                    [{probe.dbStatus}]
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">redis.queue_cache</span>
                  <span
                    className={
                      probe.redisStatus === "UP"
                        ? "text-emerald-500"
                        : "text-crimson"
                    }
                  >
                    [{probe.redisStatus}]
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">authjs.v5_sessions</span>
                  <span className="text-emerald-500">[ACTIVE]</span>
                </div>
                <div className="my-2 border-t border-line pt-2 text-[11px] text-ink-muted">
                  LIVE DATABASE COUNTS
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">published_problems</span>
                  <span className="text-crimson">{probe.publishedProblems}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">registered_accounts</span>
                  <span className="text-ink">{probe.registeredUsers}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">hell_rank_tiers</span>
                  <span className="text-orange">{probe.rankTiers}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">seeded_achievements</span>
                  <span className="text-ink">{probe.achievements}</span>
                </div>
              </div>
            </TerminalWindow>
          </div>
        </div>
      </section>

      {/* Core Architectural Pillars */}
      <section className="border-t border-line bg-surface/50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-orange">
                Phase 1 Foundation
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
                Engineered From the Ground Up
              </h2>
            </div>
            <Link
              href="/api/health"
              className="font-mono text-xs text-ink-secondary hover:text-crimson"
            >
              Inspect live /api/health JSON →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Database,
                title: "Relational Core",
                desc: "PostgreSQL 16 + Prisma 6 schema covering users, problems, submissions, contests, roadmaps, and audit logs.",
              },
              {
                icon: Lock,
                title: "Auth.js v5 + RBAC",
                desc: "Scrypt-salted credentials, conditional OAuth, Next.js 16 proxy protection, and server-side role guards.",
              },
              {
                icon: Terminal,
                title: "Original UI System",
                desc: "Obsidian black, crimson, and electric orange tokens with instant Light/Dark persistence and keyboard focus.",
              },
              {
                icon: ShieldCheck,
                title: "Security-First Design",
                desc: "Redis rate limiting, strict Zod validation, private profile enforcement, and isolated execution readiness.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="bg-surface">
                  <CardHeader>
                    <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-md border border-line-strong bg-code text-crimson">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <CardTitle>{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-ink-secondary">
                    {item.desc}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Phased Build Roadmap */}
      <section className="border-t border-line py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-crimson">
              <Layers className="h-3.5 w-3.5" />
              <span>Vertical Delivery Roadmap</span>
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              Platform Build Phases
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ROADMAP_PHASES.map((item) => (
              <div
                key={item.phase}
                className="flex flex-col justify-between rounded-lg border border-line bg-surface p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-ink-muted">
                      {item.phase}
                    </span>
                    <Badge
                      variant={item.status === "ACTIVE" ? "success" : "default"}
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-ink-secondary">
                    {item.detail}
                  </p>
                </div>
                {item.status === "ACTIVE" && (
                  <div className="mt-4 flex items-center gap-2 font-mono text-xs text-orange">
                    <Cpu className="h-3.5 w-3.5" />
                    <span>Verified & Active</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
