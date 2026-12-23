import { NextResponse } from "next/server";
import { compilerJobKey } from "@/lib/queue";
import { redis } from "@/lib/redis";
import { canReadRun } from "@/lib/run-access";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ jobId: string }> },
) {
  const { jobId } = await context.params;
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(jobId)) {
    return NextResponse.json({ error: "Invalid job ID." }, { status: 400 });
  }

  try {
    if (!(await canReadRun(request, jobId))) return NextResponse.json({ error: "Job not found or expired." }, { status: 404 });
  } catch {
    return NextResponse.json({ error: "Execution results temporarily unavailable." }, { status: 503 });
  }

  if (redis.status === "wait") {
    await redis.connect();
  }

  const raw = await redis.get(compilerJobKey(jobId));
  if (!raw) {
    return NextResponse.json({ error: "Job not found or expired." }, { status: 404 });
  }

  return NextResponse.json(JSON.parse(raw), { headers: { "Cache-Control": "no-store" } });
}
