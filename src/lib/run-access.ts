import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextResponse } from "next/server";
import { auth } from "./auth";
import { redis } from "./redis";

const COOKIE_NAME = "ctrlhell_run_session";
const TOKEN_PATTERN = /^[a-f0-9]{64}$/;
const ownerKey = (jobId: string) => `run:owner:${jobId}`;
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

function readGuestToken(request: Request): string | null {
  const item = request.headers.get("cookie")?.split(";").map((v) => v.trim())
    .find((v) => v.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1);
  return item && TOKEN_PATTERN.test(item) ? item : null;
}

export interface RunIdentity {
  principal: string;
  guestToken?: string;
}

export function createRunIdentity(request: Request, userId: string | null): RunIdentity {
  if (userId) return { principal: `user:${userId}` };
  const token = readGuestToken(request) ?? randomBytes(32).toString("hex");
  return { principal: `guest:${sha256(token)}`, guestToken: token };
}

export async function storeRunOwner(jobId: string, identity: RunIdentity) {
  if (redis.status === "wait") await redis.connect();
  await redis.set(ownerKey(jobId), identity.principal, "EX", 1800);
}

export function setRunCookie(response: NextResponse, identity: RunIdentity): NextResponse {
  if (identity.guestToken) {
    response.cookies.set(COOKIE_NAME, identity.guestToken, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "strict", path: "/", maxAge: 1800,
    });
  }
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function canReadRun(request: Request, jobId: string): Promise<boolean> {
  const session = await auth();
  if (session?.user?.isBanned) return false;
  if (redis.status === "wait") await redis.connect();
  const owner = await redis.get(ownerKey(jobId));
  if (!owner) return false;
  const token = readGuestToken(request);
  const candidate = owner.startsWith("user:")
    ? (session?.user?.id ? `user:${session.user.id}` : null)
    : (token ? `guest:${sha256(token)}` : null);
  return candidate !== null && timingSafeEqual(
    Buffer.from(sha256(owner), "hex"), Buffer.from(sha256(candidate), "hex"),
  );
}
