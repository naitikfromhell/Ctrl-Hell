import type { Difficulty, ProgrammingLanguage } from "@prisma/client";

export const DSA_TOPICS = [
  "Mathematics",
  "Arrays",
  "Strings",
  "Linked Lists",
  "Stacks",
  "Queues",
  "Hashing",
  "Sorting",
  "Binary Search",
  "Recursion",
  "Backtracking",
  "Trees",
  "Binary Search Trees",
  "Graphs",
  "Dynamic Programming",
  "Greedy Algorithms",
  "Sliding Window",
  "Two Pointers",
  "Bit Manipulation",
  "Tries",
  "Heaps",
] as const;

export type DsaTopic = (typeof DSA_TOPICS)[number];

export interface ProblemExample {
  input: string;
  output: string;
  explanation: string;
}

export interface ProblemTestCaseSpec {
  input: string;
  expectedOutput: string;
  explanation?: string;
}

export interface ProblemSeedSpec {
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: DsaTopic[];
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  examples: ProblemExample[];
  hints: string[];
  editorial: string;
  timeComplexity: string;
  spaceComplexity: string;
  timeLimitMs?: number;
  memoryLimitMb?: number;
  referenceLanguage: ProgrammingLanguage;
  referenceSolution: string;
  publicCases: ProblemTestCaseSpec[];
  hiddenCases: ProblemTestCaseSpec[];
}

export function getXpRewardForDifficulty(difficulty: Difficulty): number {
  if (difficulty === "EASY") return 40;
  if (difficulty === "MEDIUM") return 80;
  return 150;
}
