import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getContestDetailForUser } from "@/lib/contests";
import { getCurrentActor } from "@/lib/rbac";
import { ContestArenaClient } from "@/components/contests/ContestArenaClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const actor = await getCurrentActor();
  const contest = await getContestDetailForUser(
    slug,
    actor?.id,
    actor?.role === UserRole.ADMIN,
  );
  return { title: contest?.title ?? "Contest" };
}

export default async function ContestDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const actor = await getCurrentActor();
  const contest = await getContestDetailForUser(
    slug,
    actor?.id,
    actor?.role === UserRole.ADMIN,
  );
  if (!contest) {
    notFound();
  }

  return (
    <ContestArenaClient
      initialContest={contest}
      isAuthenticated={Boolean(actor)}
    />
  );
}
