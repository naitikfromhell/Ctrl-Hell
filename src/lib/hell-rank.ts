export interface HellRankTier {
  level: number;
  slug: string;
  name: string;
  minXp: number;
  accentColor: string;
  badgeGlyph: string;
  description: string;
}

export const HELL_RANKS: readonly HellRankTier[] = [
  {
    level: 1,
    slug: "rookie",
    name: "Rookie",
    minXp: 0,
    accentColor: "#94A3B8",
    badgeGlyph: ">_",
    description: "Entered the terminal. First lines compiled.",
  },
  {
    level: 2,
    slug: "script-kiddie",
    name: "Script Kiddie",
    minXp: 150,
    accentColor: "#38BDF8",
    badgeGlyph: "$_",
    description: "Warming up with core loops, arrays, and syntax discipline.",
  },
  {
    level: 3,
    slug: "bug-hunter",
    name: "Bug Hunter",
    minXp: 500,
    accentColor: "#22C55E",
    badgeGlyph: "0x",
    description: "Spotting edge cases, off-by-one traps, and invariants.",
  },
  {
    level: 4,
    slug: "code-assassin",
    name: "Code Assassin",
    minXp: 1200,
    accentColor: "#F97316",
    badgeGlyph: ">>",
    description: "Writing clean O(N log N) solutions under pressure.",
  },
  {
    level: 5,
    slug: "stack-slayer",
    name: "Stack Slayer",
    minXp: 2500,
    accentColor: "#FB7185",
    badgeGlyph: "[]",
    description: "Mastering recursion, trees, graphs, and monotonic stacks.",
  },
  {
    level: 6,
    slug: "algorithm-demon",
    name: "Algorithm Demon",
    minXp: 5000,
    accentColor: "#E11D48",
    badgeGlyph: "::",
    description: "Commanding dynamic programming, bitmasks, and shortest paths.",
  },
  {
    level: 7,
    slug: "hell-architect",
    name: "Hell Architect",
    minXp: 10000,
    accentColor: "#EA580C",
    badgeGlyph: "{}",
    description: "Designing optimal systems and conquering hard rated rounds.",
  },
  {
    level: 8,
    slug: "final-boss",
    name: "Final Boss",
    minXp: 20000,
    accentColor: "#DC143C",
    badgeGlyph: "##",
    description: "Apex problem solver of Ctrl+Hell.",
  },
] as const;

export function getHellRankForXp(xp: number): HellRankTier {
  let current = HELL_RANKS[0];
  for (const tier of HELL_RANKS) {
    if (xp >= tier.minXp) {
      current = tier;
    } else {
      break;
    }
  }
  return current;
}

export function getNextHellRank(level: number): HellRankTier | null {
  return HELL_RANKS.find((tier) => tier.level === level + 1) ?? null;
}

export function getXpProgressToNextRank(xp: number): {
  current: HellRankTier;
  next: HellRankTier | null;
  progressPercent: number;
  xpNeeded: number;
} {
  const current = getHellRankForXp(xp);
  const next = getNextHellRank(current.level);
  if (!next) {
    return { current, next: null, progressPercent: 100, xpNeeded: 0 };
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const gained = Math.max(0, xp - current.minXp);
  return {
    current,
    next,
    progressPercent: Math.min(100, Math.round((gained / span) * 100)),
    xpNeeded: Math.max(0, next.minXp - xp),
  };
}
