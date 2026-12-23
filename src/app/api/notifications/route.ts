import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: guard.actor.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        linkUrl: true,
        isRead: true,
        createdAt: true,
      },
    }),
    prisma.notification.count({
      where: { userId: guard.actor.id, isRead: false },
    }),
  ]);

  return NextResponse.json({
    unreadCount,
    notifications: notifications.map((n) => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
    })),
  });
}

export async function PATCH(request: Request) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const body = (await request.json().catch(() => ({}))) as {
    notificationId?: string;
    markAll?: boolean;
  };

  if (body.markAll) {
    await prisma.notification.updateMany({
      where: { userId: guard.actor.id, isRead: false },
      data: { isRead: true },
    });
  } else if (body.notificationId) {
    await prisma.notification.updateMany({
      where: { id: body.notificationId, userId: guard.actor.id },
      data: { isRead: true },
    });
  }

  const unreadCount = await prisma.notification.count({
    where: { userId: guard.actor.id, isRead: false },
  });

  return NextResponse.json({ unreadCount });
}
