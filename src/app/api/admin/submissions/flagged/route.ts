import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const flagged = await prisma.submission.findMany({
    where: { isFlagged: true },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      language: true,
      verdict: true,
      code: true,
      flagReason: true,
      createdAt: true,
      user: { select: { id: true, username: true, email: true } },
      problem: { select: { slug: true, title: true } },
      contest: { select: { id: true, slug: true, title: true } },
    },
  });

  return NextResponse.json({
    submissions: flagged.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    })),
  });
}
