import { NextResponse } from "next/server";
import type { Difficulty, ProblemProgressStatus } from "@prisma/client";
import { getCurrentActor } from "@/lib/rbac";
import {
  getRecommendedProblems,
  listProblemsForCatalog,
} from "@/lib/problems-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const actor = await getCurrentActor();
  const url = new URL(request.url);

  const q = url.searchParams.get("q") ?? undefined;
  const topic = url.searchParams.get("topic") ?? undefined;
  const rawDifficulty = url.searchParams.get("difficulty") ?? "";
  const rawStatus = url.searchParams.get("status") ?? "";
  const bookmarked = url.searchParams.get("bookmarked") === "true";
  const page = Number(url.searchParams.get("page") || "1");
  const pageSize = Number(url.searchParams.get("pageSize") || "20");

  const difficulty = (
    ["EASY", "MEDIUM", "HARD"].includes(rawDifficulty) ? rawDifficulty : ""
  ) as Difficulty | "";
  const status = (
    ["UNATTEMPTED", "ATTEMPTED", "SOLVED"].includes(rawStatus) ? rawStatus : ""
  ) as ProblemProgressStatus | "";

  const [catalog, recommendations] = await Promise.all([
    listProblemsForCatalog({
      userId: actor?.id,
      q,
      topic,
      difficulty,
      status,
      bookmarked,
      page: Number.isFinite(page) ? page : 1,
      pageSize: Number.isFinite(pageSize) ? pageSize : 20,
    }),
    getRecommendedProblems(actor?.id),
  ]);

  return NextResponse.json({
    ...catalog,
    recommendations,
  });
}
