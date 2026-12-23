import { describe, expect, it } from "vitest";
import {
  HELL_RANKS,
  getHellRankForXp,
  getXpProgressToNextRank,
} from "@/lib/hell-rank";

describe("Hell Rank progression tiers", () => {
  it("defines 8 strictly ascending rank tiers", () => {
    expect(HELL_RANKS).toHaveLength(8);
    expect(HELL_RANKS[0].name).toBe("Rookie");
    expect(HELL_RANKS[7].name).toBe("Final Boss");
    for (let i = 1; i < HELL_RANKS.length; i += 1) {
      expect(HELL_RANKS[i].minXp).toBeGreaterThan(HELL_RANKS[i - 1].minXp);
    }
  });

  it("computes exact rank and progress percentages", () => {
    expect(getHellRankForXp(0).name).toBe("Rookie");
    expect(getHellRankForXp(149).name).toBe("Rookie");
    expect(getHellRankForXp(150).name).toBe("Script Kiddie");
    expect(getHellRankForXp(25000).name).toBe("Final Boss");

    const mid = getXpProgressToNextRank(75);
    expect(mid.current.name).toBe("Rookie");
    expect(mid.next?.name).toBe("Script Kiddie");
    expect(mid.progressPercent).toBe(50);
    expect(mid.xpNeeded).toBe(75);

    const max = getXpProgressToNextRank(30000);
    expect(max.next).toBeNull();
    expect(max.progressPercent).toBe(100);
  });
});
