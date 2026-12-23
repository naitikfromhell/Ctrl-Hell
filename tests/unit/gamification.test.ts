import { describe, expect, it } from "vitest";
import { computeNextStreak } from "@/lib/gamification";

describe("Phase 4 streak calculation unit tests", () => {
  it("starts streak at 1 on first solve and avoids double-counting same UTC day", () => {
    const day1Morning = new Date("2026-12-20T08:00:00Z");
    const s1 = computeNextStreak({
      currentStreak: 0,
      longestStreak: 0,
      lastSolvedAt: null,
      now: day1Morning,
    });
    expect(s1).toEqual({ currentStreak: 1, longestStreak: 1 });

    const day1Evening = new Date("2026-12-20T22:30:00Z");
    const s2 = computeNextStreak({
      currentStreak: s1.currentStreak,
      longestStreak: s1.longestStreak,
      lastSolvedAt: day1Morning,
      now: day1Evening,
    });
    expect(s2).toEqual({ currentStreak: 1, longestStreak: 1 });
  });

  it("increments on consecutive UTC day and resets after missed day while preserving longest", () => {
    const day1 = new Date("2026-12-20T23:50:00Z");
    const day2 = new Date("2026-12-21T00:10:00Z");
    const s2 = computeNextStreak({
      currentStreak: 4,
      longestStreak: 4,
      lastSolvedAt: day1,
      now: day2,
    });
    expect(s2).toEqual({ currentStreak: 5, longestStreak: 5 });

    const day4 = new Date("2026-12-23T12:00:00Z");
    const sReset = computeNextStreak({
      currentStreak: 5,
      longestStreak: 5,
      lastSolvedAt: day2,
      now: day4,
    });
    expect(sReset).toEqual({ currentStreak: 1, longestStreak: 5 });
  });
});
