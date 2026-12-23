import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/rbac";
import { getRoadmapsWithProgress } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getCurrentActor();
  const roadmaps = await getRoadmapsWithProgress(actor?.id);
  return NextResponse.json({ roadmaps });
}
