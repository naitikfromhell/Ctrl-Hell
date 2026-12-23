import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { getContestDetailForUser } from "@/lib/contests";
import { getCurrentActor } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const actor = await getCurrentActor();
  const contest = await getContestDetailForUser(
    slug,
    actor?.id,
    actor?.role === UserRole.ADMIN,
  );

  if (!contest) {
    return NextResponse.json({ error: "Contest not found." }, { status: 404 });
  }

  return NextResponse.json({ contest });
}
