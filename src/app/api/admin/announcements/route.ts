import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { adminAnnouncementSchema } from "@/lib/validators/phase5";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const announcements = await prisma.announcement.findMany({
    orderBy: { createdAt: "desc" },
    take: 40,
    include: { author: { select: { username: true } } },
  });

  return NextResponse.json({
    announcements: announcements.map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      severity: a.severity,
      isActive: a.isActive,
      authorUsername: a.author?.username ?? "system",
      createdAt: a.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = adminAnnouncementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid announcement." },
      { status: 400 },
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const ann = await tx.announcement.create({
      data: {
        title: parsed.data.title,
        body: parsed.data.body,
        severity: parsed.data.severity,
        isActive: parsed.data.isActive,
        authorId: guard.actor.id,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: guard.actor.id,
        action: "ADMIN_CREATE_ANNOUNCEMENT",
        targetType: "Announcement",
        targetId: ann.id,
        metadata: { title: ann.title, severity: ann.severity },
      },
    });
    return ann;
  });

  return NextResponse.json(
    {
      announcement: {
        ...created,
        createdAt: created.createdAt.toISOString(),
      },
    },
    { status: 201 },
  );
}
