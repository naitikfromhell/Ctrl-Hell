export interface ContestSeedEntry {
  slug: string;
  title: string;
  description: string;
  rules: string;
  offsetStartHours: number;
  durationHours: number;
  isRated: boolean;
  penaltyMinutes: number;
  problems: Array<{
    orderLabel: string;
    problemSlug: string;
    points: number;
  }>;
}

export const CONTESTS_SEED: ContestSeedEntry[] = [
  {
    slug: "ctrl-hell-round-0-genesis",
    title: "Ctrl+Hell Round #0 — Genesis Archive",
    description:
      "Inaugural rated algorithmic round spanning hashing, array subsegments, and monotonic stacks. Open for post-contest upsolving.",
    rules:
      "3 problems · 2-hour sprint · Each wrong submission adds a 10-minute penalty once the problem is solved. Post-contest submissions count toward practice only.",
    offsetStartHours: -24 * 7 - 2,
    durationHours: 2,
    isRated: true,
    penaltyMinutes: 10,
    problems: [
      { orderLabel: "A", problemSlug: "target-latency-pair", points: 100 },
      { orderLabel: "B", problemSlug: "max-net-surge", points: 200 },
      { orderLabel: "C", problemSlug: "histogram-max-rectangle", points: 400 },
    ],
  },
  {
    slug: "ctrl-hell-weekly-blitz-1",
    title: "Ctrl+Hell Weekly Blitz #1",
    description:
      "Active rated coding contest testing number theory fundamentals, modular arithmetic, and prefix-suffix sweeps.",
    rules:
      "3 problems · Rated contest · Wrong submissions incur a 10-minute tie-break penalty after acceptance. Identical code across accounts is automatically flagged for admin review.",
    offsetStartHours: -1,
    durationHours: 24 * 7,
    isRated: true,
    penaltyMinutes: 10,
    problems: [
      { orderLabel: "A", problemSlug: "signal-harmonic-gcd", points: 100 },
      { orderLabel: "B", problemSlug: "obsidian-modular-power", points: 200 },
      { orderLabel: "C", problemSlug: "array-selfless-product", points: 300 },
    ],
  },
  {
    slug: "ctrl-hell-inferno-open",
    title: "Ctrl+Hell Inferno Open #2",
    description:
      "Upcoming rated tournament covering sieves, canonical string grouping, and palindromic linear-time matching.",
    rules:
      "3 problems · 2-hour timed contest · Problem statements unlock automatically at the scheduled start timestamp.",
    offsetStartHours: 24 * 5,
    durationHours: 2,
    isRated: true,
    penaltyMinutes: 10,
    problems: [
      { orderLabel: "A", problemSlug: "prime-sector-sieve", points: 150 },
      { orderLabel: "B", problemSlug: "anagram-signature-groups", points: 250 },
      { orderLabel: "C", problemSlug: "manacher-palindromic-core", points: 450 },
    ],
  },
];
