import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/rbac";
import { listContests } from "@/lib/contests";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getCurrentActor();
  const contests = await listContests(actor?.id);
  return NextResponse.json({ contests });
}
