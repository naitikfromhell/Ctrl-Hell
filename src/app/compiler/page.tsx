import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CompilerWorkspace } from "@/components/compiler/CompilerWorkspace";

export const metadata: Metadata = {
  title: "Online Compiler",
};

export default async function CompilerPage() {
  const session = await auth();
  let preferredLanguage:
    | "C"
    | "CPP17"
    | "CPP20"
    | "CPP23"
    | "PYTHON"
    | "JAVA"
    | "JAVASCRIPT"
    | "TYPESCRIPT"
    | "GO"
    | "RUST" = "CPP20";
  let editorFontSize = 14;
  let editorTabSize = 2;
  let defaultHellbotLanguage: "ENGLISH" | "HINGLISH" = "ENGLISH";

  if (session?.user?.id) {
    const prefs = await prisma.userPreferences.findUnique({
      where: { userId: session.user.id },
      select: {
        preferredLanguage: true,
        editorFontSize: true,
        editorTabSize: true,
        hellbotLanguage: true,
      },
    });
    if (prefs) {
      preferredLanguage = prefs.preferredLanguage;
      editorFontSize = prefs.editorFontSize;
      editorTabSize = prefs.editorTabSize;
      defaultHellbotLanguage = prefs.hellbotLanguage;
    }
  }

  return (
    <CompilerWorkspace
      initialLanguage={preferredLanguage}
      initialFontSize={editorFontSize}
      initialTabSize={editorTabSize}
      isAuthenticated={Boolean(session?.user?.id)}
      defaultHellbotLanguage={defaultHellbotLanguage}
    />
  );
}
