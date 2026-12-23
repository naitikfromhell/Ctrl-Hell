import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/rbac";
import { PlaylistsClient } from "@/components/playlists/PlaylistsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Problem Playlists",
};

export default async function PlaylistsPage() {
  const actor = await getCurrentActor();
  const where = actor
    ? { OR: [{ userId: actor.id }, { isPublic: true }] }
    : { isPublic: true };

  const playlists = await prisma.problemPlaylist.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 40,
    include: { user: { select: { username: true } } },
  });

  return (
    <PlaylistsClient
      isAuthenticated={Boolean(actor)}
      initialPlaylists={playlists.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        isPublic: p.isPublic,
        problemCount: p.problemIds.length,
        ownerUsername: p.user.username ?? "coder",
        isOwner: Boolean(actor && p.userId === actor.id),
        updatedAt: p.updatedAt.toISOString(),
      }))}
    />
  );
}
