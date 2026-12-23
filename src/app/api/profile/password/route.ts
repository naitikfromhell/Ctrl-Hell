import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { changePasswordSchema } from "@/lib/validators/profile";
import { hashPassword, verifyPassword } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const ip = getClientIp(request);
  const rate = await checkRateLimit(
    `pw-change:${guard.actor.id}:${ip}`,
    10,
    15 * 60 * 1000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many password update attempts. Please try again later." },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid password payload." },
      { status: 400 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: guard.actor.id },
    select: { passwordHash: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  if (user.passwordHash) {
    if (!parsed.data.currentPassword) {
      return NextResponse.json(
        { error: "Current password is required." },
        { status: 400 },
      );
    }
    const matches = await verifyPassword(
      parsed.data.currentPassword,
      user.passwordHash,
    );
    if (!matches) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 403 },
      );
    }
  }

  const newHash = await hashPassword(parsed.data.newPassword);
  await prisma.user.update({
    where: { id: guard.actor.id },
    data: { passwordHash: newHash },
  });

  return NextResponse.json({ updated: true });
}
