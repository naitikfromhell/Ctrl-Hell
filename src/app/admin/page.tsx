import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getCurrentActor } from "@/lib/rbac";
import { AdminPanelClient } from "@/components/admin/AdminPanelClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Command Center",
};

export default async function AdminPage() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login?callbackUrl=/admin");
  }
  if (actor.role !== UserRole.ADMIN) {
    redirect("/");
  }

  return (
    <AdminPanelClient
      currentUserId={actor.id}
      actorLabel={actor.username ?? actor.email}
    />
  );
}
