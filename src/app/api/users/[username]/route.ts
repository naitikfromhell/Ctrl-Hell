import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canViewProfile, getCurrentActor } from "@/lib/rbac";

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> },
) {
  const { username } = await context.params;
  const normalized = username.trim().toLowerCase();

  const target = await prisma.user.findUnique({
    where: { username: normalized },
    select: {
      id: true,
      name: true,
      username: true,
      image: true,
      role: true,
      bio: true,
      location: true,
      websiteUrl: true,
      githubHandle: true,
      isProfilePublic: true,
      xp: true,
      hellRankLevel: true,
      currentStreak: true,
      longestStreak: true,
      contestRating: true,
      maxContestRating: true,
      createdAt: true,
    },
  });

  if (!target) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  const viewer = await getCurrentActor();
  if (!canViewProfile(target, viewer)) {
    return NextResponse.json(
      { error: "This profile is private." },
      { status: 403 },
    );
  }

  return NextResponse.json({ profile: target });
}
