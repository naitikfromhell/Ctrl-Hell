import { NextResponse } from "next/server";
import { getLeaderboard } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const page = Number(url.searchParams.get("page") || "1");
  const pageSize = Number(url.searchParams.get("pageSize") || "25");

  const data = await getLeaderboard(
    Number.isFinite(page) ? page : 1,
    Number.isFinite(pageSize) ? pageSize : 25,
  );
  return NextResponse.json(data);
}
