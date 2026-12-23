import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SessionProvider } from "next-auth/react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SettingsClient } from "@/components/profile/SettingsClient";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/settings");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { preferences: true },
  });

  if (!user) {
    redirect("/login");
  }

  return (
    <SessionProvider session={session}>
      <SettingsClient
        initialData={{
          id: user.id,
          name: user.name ?? "",
          username: user.username ?? "",
          email: user.email,
          role: user.role,
          bio: user.bio ?? "",
          location: user.location ?? "",
          websiteUrl: user.websiteUrl ?? "",
          githubHandle: user.githubHandle ?? "",
          isProfilePublic: user.isProfilePublic,
          hasPassword: Boolean(user.passwordHash),
          preferences: {
            theme: user.preferences?.theme ?? "DARK",
            preferredLanguage: user.preferences?.preferredLanguage ?? "CPP20",
            editorFontSize: user.preferences?.editorFontSize ?? 14,
            editorTabSize: user.preferences?.editorTabSize ?? 2,
            editorKeybinding: user.preferences?.editorKeybinding ?? "STANDARD",
            hellbotLanguage: user.preferences?.hellbotLanguage ?? "ENGLISH",
            emailNotifications: user.preferences?.emailNotifications ?? true,
            practiceReminderTime: user.preferences?.practiceReminderTime ?? "",
          },
        }}
      />
    </SessionProvider>
  );
}
