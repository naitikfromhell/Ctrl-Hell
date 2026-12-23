import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (q.length < 2) {
    return NextResponse.json({
      problems: [],
      contests: [],
      roadmaps: [],
      users: [],
      playlists: [],
    });
  }

  const [problems, contests, roadmaps, users, playlists] = await Promise.all([
    prisma.problem.findMany({
      where: {
        isPublished: true,
        isCustom: false,
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { slug: { contains: q, mode: "insensitive" } },
          { topics: { has: q } },
        ],
      },
      take: 6,
      select: { slug: true, title: true, difficulty: true, topics: true },
    }),
    prisma.contest.findMany({
      where: {
        isPublished: true,
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { slug: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 4,
      select: { slug: true, title: true, startsAt: true, endsAt: true },
    }),
    prisma.studyRoadmap.findMany({
      where: {
        isPublished: true,
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { category: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 4,
      select: { slug: true, title: true, category: true },
    }),
    prisma.user.findMany({
      where: {
        isProfilePublic: true,
        isBanned: false,
        OR: [
          { username: { contains: q, mode: "insensitive" } },
          { name: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 4,
      select: { username: true, name: true, xp: true },
    }),
    prisma.problemPlaylist.findMany({
      where: {
        isPublic: true,
        title: { contains: q, mode: "insensitive" },
      },
      take: 4,
      select: { id: true, title: true },
    }),
  ]);

  return NextResponse.json({
    problems,
    contests: contests.map((c) => ({
      ...c,
      startsAt: c.startsAt.toISOString(),
      endsAt: c.endsAt.toISOString(),
    })),
    roadmaps,
    users,
    playlists,
  });
}
