import { NextResponse } from "next/server";
import { getHellBotStatus } from "@/lib/hellbot/provider";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = getHellBotStatus();
  return NextResponse.json(status);
}
