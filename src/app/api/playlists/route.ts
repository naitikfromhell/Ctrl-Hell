import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentActor, requireApiAuth } from "@/lib/rbac";
import { playlistCreateSchema } from "@/lib/validators/phase5";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getCurrentActor();

  const where = actor
    ? { OR: [{ userId: actor.id }, { isPublic: true }] }
    : { isPublic: true };

  const playlists = await prisma.problemPlaylist.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 40,
    include: {
      user: { select: { username: true } },
    },
  });

  return NextResponse.json({
    playlists: playlists.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      isPublic: p.isPublic,
      problemCount: p.problemIds.length,
      problemIds: p.problemIds,
      ownerUsername: p.user.username ?? "coder",
      isOwner: Boolean(actor && p.userId === actor.id),
      updatedAt: p.updatedAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = playlistCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid playlist payload." },
      { status: 400 },
    );
  }

  const created = await prisma.problemPlaylist.create({
    data: {
      userId: guard.actor.id,
      title: parsed.data.title,
      description: parsed.data.description,
      isPublic: parsed.data.isPublic,
      problemIds: [...new Set(parsed.data.problemIds)],
    },
  });

  return NextResponse.json(
    {
      playlist: {
        id: created.id,
        title: created.title,
        description: created.description,
        isPublic: created.isPublic,
        problemIds: created.problemIds,
        updatedAt: created.updatedAt.toISOString(),
      },
    },
    { status: 201 },
  );
}
