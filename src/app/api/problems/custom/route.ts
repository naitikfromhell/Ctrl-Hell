import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { customProblemSchema } from "@/lib/validators/phase5";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const customProblems = await prisma.problem.findMany({
    where: { isCustom: true, authorId: guard.actor.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      difficulty: true,
      topics: true,
      createdAt: true,
      _count: { select: { testCases: true } },
    },
  });

  return NextResponse.json({
    problems: customProblems.map((p) => ({
      ...p,
      testCaseCount: p._count.testCases,
      createdAt: p.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = customProblemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid custom problem." },
      { status: 400 },
    );
  }

  const baseSlug = parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
  const slug = `custom-${baseSlug || "challenge"}-${randomBytes(3).toString("hex")}`;

  const firstCase = parsed.data.testCases[0];
  const created = await prisma.problem.create({
    data: {
      slug,
      title: parsed.data.title,
      statement: parsed.data.statement,
      inputFormat: parsed.data.inputFormat,
      outputFormat: parsed.data.outputFormat,
      constraints: parsed.data.constraints,
      difficulty: parsed.data.difficulty,
      topics: parsed.data.topics,
      examples: [
        {
          input: firstCase.input,
          output: firstCase.expectedOutput,
          explanation: firstCase.explanation ?? "Sample test case.",
        },
      ],
      hints: ["Break down edge cases and validate against custom inputs."],
      editorial: "Author-created custom practice challenge.",
      referenceSolution: "# Custom challenge",
      referenceLanguage: "PYTHON",
      timeComplexity: "Depends on solution",
      spaceComplexity: "Depends on solution",
      timeLimitMs: parsed.data.timeLimitMs,
      memoryLimitMb: parsed.data.memoryLimitMb,
      xpReward: 0,
      isPublished: false,
      isCustom: true,
      authorId: guard.actor.id,
      starterCodes: {
        createMany: {
          data: SUPPORTED_LANGUAGES.map((lang) => ({
            language: lang.id,
            code: lang.starterCode,
          })),
        },
      },
      testCases: {
        createMany: {
          data: parsed.data.testCases.map((tc, idx) => ({
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            isPublic: tc.isPublic,
            explanation: tc.explanation ?? null,
            orderIndex: idx,
          })),
        },
      },
    },
    select: { id: true, slug: true, title: true },
  });

  return NextResponse.json({ problem: created }, { status: 201 });
}
