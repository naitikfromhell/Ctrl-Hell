import { NextResponse } from "next/server";
import { compilerJobKey } from "@/lib/queue";
import { redis } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ jobId: string }> },
) {
  const { jobId } = await context.params;
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(jobId)) {
    return NextResponse.json({ error: "Invalid job ID." }, { status: 400 });
  }

  if (redis.status === "wait") {
    await redis.connect();
  }

  const raw = await redis.get(compilerJobKey(jobId));
  if (!raw) {
    return NextResponse.json({ error: "Job not found or expired." }, { status: 404 });
  }

  return NextResponse.json(JSON.parse(raw));
}
