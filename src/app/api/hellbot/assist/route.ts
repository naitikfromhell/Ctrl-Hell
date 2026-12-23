import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import {
  getHellBotStatus,
  HellBotUnconfiguredError,
  HellBotUpstreamError,
  invokeHellBot,
} from "@/lib/hellbot/provider";
import type { HellBotProblemContext } from "@/lib/hellbot/types";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { requireApiAuth } from "@/lib/rbac";
import { hellbotAssistSchema } from "@/lib/validators/hellbot";

export async function POST(request: Request) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const status = getHellBotStatus();
  if (!status.available) {
    return NextResponse.json(
      {
        error:
          status.reason ??
          "HellBot AI is unavailable because no server-side AI provider API key is configured.",
        code: "AI_PROVIDER_UNCONFIGURED",
      },
      { status: 503 },
    );
  }

  const ip = getClientIp(request);
  const rate = await checkRateLimit(
    `hellbot:${guard.actor.id}:${ip}`,
    20,
    5 * 60_000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "HellBot rate limit exceeded. Wait a couple of minutes before querying again." },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = hellbotAssistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid HellBot request." },
      { status: 400 },
    );
  }

  let assistantLanguage = parsed.data.assistantLanguage;
  if (!assistantLanguage) {
    const prefs = await prisma.userPreferences.findUnique({
      where: { userId: guard.actor.id },
      select: { hellbotLanguage: true },
    });
    assistantLanguage = prefs?.hellbotLanguage ?? "ENGLISH";
  }

  let problemContext: HellBotProblemContext | null = null;
  if (parsed.data.problemSlug) {
    const prob = await prisma.problem.findUnique({
      where: { slug: parsed.data.problemSlug },
      select: {
        slug: true,
        title: true,
        difficulty: true,
        topics: true,
        statement: true,
        constraints: true,
        inputFormat: true,
        outputFormat: true,
        timeLimitMs: true,
        memoryLimitMb: true,
        isPublished: true,
        isCustom: true,
        authorId: true,
        // Strictly public test cases ONLY — never expose hidden test cases or referenceSolution
        testCases: {
          where: { isPublic: true },
          orderBy: { orderIndex: "asc" },
          select: { input: true, expectedOutput: true },
        },
      },
    });

    const canAccess =
      Boolean(prob?.isPublished) ||
      Boolean(prob?.isCustom && prob.authorId === guard.actor.id) ||
      guard.actor.role === UserRole.ADMIN;

    if (prob && canAccess) {
      problemContext = {
        slug: prob.slug,
        title: prob.title,
        difficulty: prob.difficulty,
        topics: prob.topics,
        statement: prob.statement,
        constraints: prob.constraints,
        inputFormat: prob.inputFormat,
        outputFormat: prob.outputFormat,
        timeLimitMs: prob.timeLimitMs,
        memoryLimitMb: prob.memoryLimitMb,
        publicCases: prob.testCases,
      };
    }
  }

  try {
    const result = await invokeHellBot({
      mode: parsed.data.mode,
      assistantLanguage,
      programmingLanguage: parsed.data.programmingLanguage,
      code: parsed.data.code,
      userMessage: parsed.data.userMessage,
      hintLevel: parsed.data.hintLevel,
      problemContext,
      executionContext: parsed.data.executionContext,
      history: parsed.data.history,
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof HellBotUnconfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "AI_PROVIDER_UNCONFIGURED" },
        { status: 503 },
      );
    }
    if (err instanceof HellBotUpstreamError) {
      logger.warn("HellBot upstream failure", {
        userId: guard.actor.id,
        error: err.message,
      });
      return NextResponse.json(
        { error: `AI provider request failed: ${err.message}` },
        { status: 502 },
      );
    }
    logger.error("Unexpected HellBot error", {
      userId: guard.actor.id,
      error: err,
    });
    return NextResponse.json(
      { error: "Unexpected error contacting HellBot service." },
      { status: 500 },
    );
  }
}
