import type { Prisma, PrismaClient } from "@prisma/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

export async function createNotification(
  db: DbClient,
  params: {
    userId: string;
    type: string;
    title: string;
    message: string;
    linkUrl?: string | null;
  },
) {
  return db.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      linkUrl: params.linkUrl ?? null,
    },
  });
}

export async function evaluatePracticeReminder(
  db: PrismaClient,
  userId: string,
): Promise<{
  reminderTime: string | null;
  solvedToday: boolean;
  shouldRemindNow: boolean;
}> {
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  const [prefs, solvedTodayCount] = await Promise.all([
    db.userPreferences.findUnique({
      where: { userId },
      select: { practiceReminderTime: true },
    }),
    db.submission.count({
      where: {
        userId,
        verdict: "ACCEPTED",
        createdAt: { gte: todayUtc },
      },
    }),
  ]);

  const reminderTime = prefs?.practiceReminderTime?.trim() || null;
  const solvedToday = solvedTodayCount > 0;
  if (!reminderTime || solvedToday) {
    return { reminderTime, solvedToday, shouldRemindNow: false };
  }

  const [hh, mm] = reminderTime.split(":").map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) {
    return { reminderTime, solvedToday, shouldRemindNow: false };
  }

  const nowMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const targetMinutes = hh * 60 + mm;
  const shouldRemindNow = nowMinutes >= targetMinutes;

  if (shouldRemindNow) {
    const existingToday = await db.notification.count({
      where: {
        userId,
        type: "PRACTICE_REMINDER",
        createdAt: { gte: todayUtc },
      },
    });
    if (existingToday === 0) {
      await createNotification(db, {
        userId,
        type: "PRACTICE_REMINDER",
        title: "Daily Practice Reminder",
        message:
          "Keep your coding streak alive — solve today's challenge or tackle a weak topic problem.",
        linkUrl: "/problems",
      });
    }
  }

  return { reminderTime, solvedToday, shouldRemindNow };
}
