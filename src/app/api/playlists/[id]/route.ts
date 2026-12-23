import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentActor, requireApiAuth } from "@/lib/rbac";
import { playlistPatchSchema } from "@/lib/validators/phase5";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const actor = await getCurrentActor();

  const playlist = await prisma.problemPlaylist.findUnique({
    where: { id },
    include: { user: { select: { username: true } } },
  });

  if (!playlist || (!playlist.isPublic && playlist.userId !== actor?.id)) {
    return NextResponse.json({ error: "Playlist not found." }, { status: 404 });
  }

  const problems =
    playlist.problemIds.length > 0
      ? await prisma.problem.findMany({
          where: { id: { in: playlist.problemIds }, isPublished: true },
          select: {
            id: true,
            slug: true,
            title: true,
            difficulty: true,
            topics: true,
            xpReward: true,
          },
        })
      : [];

  const solvedIds = new Set<string>();
  if (actor && playlist.problemIds.length > 0) {
    const solved = await prisma.userProblemProgress.findMany({
      where: {
        userId: actor.id,
        problemId: { in: playlist.problemIds },
        status: "SOLVED",
      },
      select: { problemId: true },
    });
    for (const s of solved) solvedIds.add(s.problemId);
  }

  const byId = new Map(problems.map((p) => [p.id, p]));
  const orderedProblems = playlist.problemIds
    .map((pid) => byId.get(pid))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({
      ...p,
      solved: solvedIds.has(p.id),
    }));

  return NextResponse.json({
    playlist: {
      id: playlist.id,
      title: playlist.title,
      description: playlist.description,
      isPublic: playlist.isPublic,
      ownerUsername: playlist.user.username ?? "coder",
      isOwner: Boolean(actor && playlist.userId === actor.id),
      updatedAt: playlist.updatedAt.toISOString(),
      problems: orderedProblems,
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const playlist = await prisma.problemPlaylist.findUnique({ where: { id } });
  if (!playlist || playlist.userId !== guard.actor.id) {
    return NextResponse.json({ error: "Playlist not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = playlistPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid playlist update." },
      { status: 400 },
    );
  }

  let nextIds = [...playlist.problemIds];
  if (parsed.data.addProblemId) {
    const exists = await prisma.problem.findUnique({
      where: { id: parsed.data.addProblemId },
      select: { id: true, isPublished: true },
    });
    if (!exists || !exists.isPublished) {
      return NextResponse.json({ error: "Problem not found." }, { status: 404 });
    }
    if (!nextIds.includes(parsed.data.addProblemId)) {
      nextIds.push(parsed.data.addProblemId);
    }
  }
  if (parsed.data.removeProblemId) {
    nextIds = nextIds.filter((pid) => pid !== parsed.data.removeProblemId);
  }

  const updated = await prisma.problemPlaylist.update({
    where: { id },
    data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description }
        : {}),
      ...(parsed.data.isPublic !== undefined
        ? { isPublic: parsed.data.isPublic }
        : {}),
      problemIds: nextIds,
    },
  });

  return NextResponse.json({ playlist: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const playlist = await prisma.problemPlaylist.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });
  if (!playlist || playlist.userId !== guard.actor.id) {
    return NextResponse.json({ error: "Playlist not found." }, { status: 404 });
  }

  await prisma.problemPlaylist.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
