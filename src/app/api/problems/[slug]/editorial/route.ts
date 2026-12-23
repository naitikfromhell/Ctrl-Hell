import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/rbac";
import { getProtectedEditorialAndSolution } from "@/lib/problems-service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { slug } = await context.params;
  const data = await getProtectedEditorialAndSolution(slug, guard.actor);
  if (!data) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  return NextResponse.json(data);
}
