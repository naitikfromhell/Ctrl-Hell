import { createHash } from "node:crypto";
import { redis } from "./redis";

const GLOBAL_KEY = "judge:admission:global";
const actorKey = (principal: string) =>
  `judge:admission:actor:${createHash("sha256").update(principal).digest("hex")}`;
const leaseKey = (id: string) => `judge:admission:lease:${id}`;
const LEASE_MS = 30 * 60_000;

const RESERVE_LUA = `
local time = redis.call('TIME')
local now = time[1] * 1000 + math.floor(time[2] / 1000)
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now)
redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', now)
if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[2]) or redis.call('ZCARD', KEYS[2]) >= tonumber(ARGV[3]) then return 0 end
local expiry = now + tonumber(ARGV[4])
redis.call('ZADD', KEYS[1], expiry, ARGV[1])
redis.call('ZADD', KEYS[2], expiry, ARGV[1])
redis.call('PEXPIRE', KEYS[2], tonumber(ARGV[4]))
redis.call('SET', KEYS[3], KEYS[2], 'PX', tonumber(ARGV[4]))
return 1
`;
const RELEASE_LUA = `
local actor = redis.call('GET', KEYS[2])
redis.call('ZREM', KEYS[1], ARGV[1])
if actor then redis.call('ZREM', actor, ARGV[1]) end
redis.call('DEL', KEYS[2])
return 1
`;

function limit(value: string | undefined, fallback: number, max: number) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= max ? n : fallback;
}

/** Atomic shared budget across the compiler and official judge queues. */
export async function reserveExecutionSlot(jobId: string, principal: string): Promise<boolean> {
  if (redis.status === "wait") await redis.connect();
  const result = await redis.eval(RESERVE_LUA, 3, GLOBAL_KEY, actorKey(principal),
    leaseKey(jobId), jobId, limit(process.env.JUDGE_GLOBAL_PENDING_LIMIT, 128, 1024),
    limit(process.env.JUDGE_ACTOR_PENDING_LIMIT, 4, 20), LEASE_MS);
  return Number(result) === 1;
}

export async function releaseExecutionSlot(jobId: string) {
  if (redis.status === "wait") await redis.connect();
  await redis.eval(RELEASE_LUA, 2, GLOBAL_KEY, leaseKey(jobId), jobId);
}
