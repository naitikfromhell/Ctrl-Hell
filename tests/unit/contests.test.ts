import { describe, expect, it } from "vitest";
import {
  computeEloContestRatings,
  getContestPhase,
  normalizeCodeFingerprint,
} from "@/lib/contests";

describe("Phase 5 Contests & Integrity Engine", () => {
  it("computes UPCOMING, LIVE, and ENDED contest phases accurately", () => {
    const start = new Date("2026-12-24T10:00:00.000Z");
    const end = new Date("2026-12-24T12:00:00.000Z");

    expect(
      getContestPhase({ startsAt: start, endsAt: end }, new Date("2026-12-24T09:59:59Z")),
    ).toBe("UPCOMING");
    expect(
      getContestPhase({ startsAt: start, endsAt: end }, new Date("2026-12-24T10:00:00Z")),
    ).toBe("LIVE");
    expect(
      getContestPhase({ startsAt: start, endsAt: end }, new Date("2026-12-24T12:00:00Z")),
    ).toBe("LIVE");
    expect(
      getContestPhase({ startsAt: start, endsAt: end }, new Date("2026-12-24T12:00:01Z")),
    ).toBe("ENDED");
  });

  it("normalizes whitespace and comments for duplicate code fingerprinting", () => {
    const a = normalizeCodeFingerprint(`
      # read two numbers
      import math
      a, b = map(int, input().split())
      print(math.gcd(a, b), (a // math.gcd(a, b)) * b)
    `);
    const b = normalizeCodeFingerprint(`
      import math
      a,b=map(int,input().split()) # inline comment
      print(math.gcd(a,b),(a//math.gcd(a,b))*b)
    `);
    const c = normalizeCodeFingerprint(`
      def solve():
          x = int(input())
          return x * x
      print(solve())
    `);

    expect(a.fingerprint).toBe(b.fingerprint);
    expect(a.fingerprint).not.toBe(c.fingerprint);
  });

  it("computes Elo rating adjustments favoring higher ranks and keeping rating >= 100", () => {
    const updates = computeEloContestRatings([
      { userId: "u1", rank: 1, currentRating: 1200 },
      { userId: "u2", rank: 2, currentRating: 1200 },
      { userId: "u3", rank: 3, currentRating: 1500 },
    ]);

    const u1 = updates.find((u) => u.userId === "u1")!;
    const u3 = updates.find((u) => u.userId === "u3")!;

    expect(u1.delta).toBeGreaterThan(0);
    expect(u3.delta).toBeLessThan(0);
    expect(u1.ratingAfter).toBeGreaterThan(u1.ratingBefore);
    expect(u3.ratingAfter).toBeGreaterThanOrEqual(100);

    const solo = computeEloContestRatings([
      { userId: "solo", rank: 1, currentRating: 1200 },
    ]);
    expect(solo[0].delta).toBe(0);
  });
});
