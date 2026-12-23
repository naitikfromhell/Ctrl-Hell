import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/rbac";
import { getDeveloperDashboardData } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const dashboard = await getDeveloperDashboardData(guard.actor.id);
  return NextResponse.json(dashboard);
}
