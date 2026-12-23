import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { redactSubmissionForViewer } from "@/lib/problems-service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const submission = await prisma.submission.findUnique({
    where: { id },
    include: {
      testResults: {
        orderBy: { orderIndex: "asc" },
        include: {
          testCase: {
            select: { input: true, expectedOutput: true, isPublic: true },
          },
        },
      },
    },
  });

  if (!submission) {
    return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  if (
    submission.userId !== guard.actor.id &&
    guard.actor.role !== UserRole.ADMIN
  ) {
    return NextResponse.json(
      { error: "You are not authorized to view this submission." },
      { status: 403 },
    );
  }

  return NextResponse.json({
    submission: redactSubmissionForViewer(submission),
  });
}
