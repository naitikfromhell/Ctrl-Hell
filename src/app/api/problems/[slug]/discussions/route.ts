import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getCurrentActor, requireApiAuth } from "@/lib/rbac";
import { discussionCreateSchema } from "@/lib/validators/phase5";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const actor = await getCurrentActor();

  const problem = await prisma.problem.findUnique({
    where: { slug },
    select: { id: true, isPublished: true, isCustom: true, authorId: true },
  });

  const canAccess =
    Boolean(problem?.isPublished) ||
    Boolean(problem?.isCustom && problem.authorId === actor?.id) ||
    actor?.role === UserRole.ADMIN;

  if (!problem || !canAccess) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  const threads = await prisma.discussion.findMany({
    where: { problemId: problem.id, parentId: null },
    orderBy: [{ upvotes: "desc" }, { createdAt: "desc" }],
    take: 40,
    include: {
      user: {
        select: { id: true, username: true, name: true, hellRankLevel: true },
      },
      votes: actor
        ? { where: { userId: actor.id }, select: { id: true } }
        : false,
      replies: {
        orderBy: { createdAt: "asc" },
        include: {
          user: {
            select: { id: true, username: true, name: true, hellRankLevel: true },
          },
          votes: actor
            ? { where: { userId: actor.id }, select: { id: true } }
            : false,
        },
      },
    },
  });

  return NextResponse.json({
    discussions: threads.map((t) => ({
      id: t.id,
      title: t.title,
      body: t.body,
      codeSnippet: t.codeSnippet,
      language: t.language,
      isSolutionPost: t.isSolutionPost,
      upvotes: t.upvotes,
      hasVoted: Array.isArray(t.votes) && t.votes.length > 0,
      createdAt: t.createdAt.toISOString(),
      author: {
        id: t.user.id,
        username: t.user.username ?? "anonymous",
        name: t.user.name,
        hellRankLevel: t.user.hellRankLevel,
      },
      replies: t.replies.map((r) => ({
        id: r.id,
        body: r.body,
        codeSnippet: r.codeSnippet,
        language: r.language,
        upvotes: r.upvotes,
        hasVoted: Array.isArray(r.votes) && r.votes.length > 0,
        createdAt: r.createdAt.toISOString(),
        author: {
          id: r.user.id,
          username: r.user.username ?? "anonymous",
          name: r.user.name,
          hellRankLevel: r.user.hellRankLevel,
        },
      })),
    })),
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const rate = await checkRateLimit(`discuss:${guard.actor.id}`, 12, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Discussion rate limit exceeded. Wait a minute before posting again." },
      { status: 429 },
    );
  }

  const { slug } = await context.params;
  const problem = await prisma.problem.findUnique({
    where: { slug },
    select: { id: true, isPublished: true },
  });
  if (!problem || !problem.isPublished) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = discussionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid discussion post." },
      { status: 400 },
    );
  }

  if (parsed.data.parentId) {
    const parent = await prisma.discussion.findUnique({
      where: { id: parsed.data.parentId },
      select: { id: true, problemId: true },
    });
    if (!parent || parent.problemId !== problem.id) {
      return NextResponse.json(
        { error: "Parent discussion thread not found." },
        { status: 404 },
      );
    }
  }

  const created = await prisma.discussion.create({
    data: {
      problemId: problem.id,
      userId: guard.actor.id,
      parentId: parsed.data.parentId ?? null,
      title: parsed.data.title ?? null,
      body: parsed.data.body,
      codeSnippet: parsed.data.codeSnippet || null,
      language: parsed.data.language || null,
      isSolutionPost: parsed.data.isSolutionPost,
    },
    include: {
      user: {
        select: { id: true, username: true, name: true, hellRankLevel: true },
      },
    },
  });

  return NextResponse.json(
    {
      discussion: {
        id: created.id,
        title: created.title,
        body: created.body,
        codeSnippet: created.codeSnippet,
        language: created.language,
        isSolutionPost: created.isSolutionPost,
        upvotes: created.upvotes,
        hasVoted: false,
        createdAt: created.createdAt.toISOString(),
        author: {
          id: created.user.id,
          username: created.user.username ?? "anonymous",
          name: created.user.name,
          hellRankLevel: created.user.hellRankLevel,
        },
        replies: [],
      },
    },
    { status: 201 },
  );
}
