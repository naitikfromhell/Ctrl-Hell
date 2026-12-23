import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { getCurrentActor } from "@/lib/rbac";
import { getPublicProblemBySlug } from "@/lib/problems-service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const actor = await getCurrentActor();
  const problem = await getPublicProblemBySlug(
    slug,
    actor?.id,
    actor?.role === UserRole.ADMIN,
  );

  if (!problem) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  return NextResponse.json({ problem });
}
