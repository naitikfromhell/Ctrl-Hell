import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import {
  updatePreferencesSchema,
  updateProfileSchema,
} from "@/lib/validators/profile";
import { logger } from "@/lib/logger";

export async function GET() {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const user = await prisma.user.findUnique({
    where: { id: guard.actor.id },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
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
      createdAt: true,
      passwordHash: true,
      preferences: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const { passwordHash, ...safeUser } = user;
  return NextResponse.json({
    user: {
      ...safeUser,
      hasPassword: Boolean(passwordHash),
    },
  });
}

export async function PATCH(request: Request) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  try {
    if (body.section === "preferences") {
      const parsed = updatePreferencesSchema.safeParse(body.data);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: parsed.error.issues[0]?.message ?? "Invalid preferences.",
            fieldErrors: parsed.error.flatten().fieldErrors,
          },
          { status: 400 },
        );
      }

      const prefs = await prisma.userPreferences.upsert({
        where: { userId: guard.actor.id },
        update: {
          theme: parsed.data.theme,
          preferredLanguage: parsed.data.preferredLanguage,
          editorFontSize: parsed.data.editorFontSize,
          editorTabSize: parsed.data.editorTabSize,
          editorKeybinding: parsed.data.editorKeybinding,
          hellbotLanguage: parsed.data.hellbotLanguage,
          emailNotifications: parsed.data.emailNotifications,
          practiceReminderTime: parsed.data.practiceReminderTime || null,
        },
        create: {
          userId: guard.actor.id,
          theme: parsed.data.theme,
          preferredLanguage: parsed.data.preferredLanguage,
          editorFontSize: parsed.data.editorFontSize,
          editorTabSize: parsed.data.editorTabSize,
          editorKeybinding: parsed.data.editorKeybinding,
          hellbotLanguage: parsed.data.hellbotLanguage,
          emailNotifications: parsed.data.emailNotifications,
          practiceReminderTime: parsed.data.practiceReminderTime || null,
        },
      });

      return NextResponse.json({ preferences: prefs });
    }

    const parsed = updateProfileSchema.safeParse(body.data ?? body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid profile data.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const existingUsernameOwner = await prisma.user.findUnique({
      where: { username: parsed.data.username },
      select: { id: true },
    });

    if (existingUsernameOwner && existingUsernameOwner.id !== guard.actor.id) {
      return NextResponse.json(
        { error: "That username is already taken." },
        { status: 409 },
      );
    }

    const updated = await prisma.user.update({
      where: { id: guard.actor.id },
      data: {
        name: parsed.data.name,
        username: parsed.data.username,
        bio: parsed.data.bio || null,
        location: parsed.data.location || null,
        websiteUrl: parsed.data.websiteUrl || null,
        githubHandle: parsed.data.githubHandle || null,
        isProfilePublic: parsed.data.isProfilePublic,
      },
      select: {
        id: true,
        name: true,
        username: true,
        bio: true,
        location: true,
        websiteUrl: true,
        githubHandle: true,
        isProfilePublic: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    logger.error("Profile update failed", { userId: guard.actor.id, error: err });
    return NextResponse.json(
      { error: "Failed to save profile settings." },
      { status: 500 },
    );
  }
}
