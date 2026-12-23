import { BATCH_1_PROBLEMS } from "./batch1-math-arrays-strings";
import { BATCH_2_PROBLEMS } from "./batch2-linear-ds";
import { BATCH_3_PROBLEMS } from "./batch3-recursion-trees";
import { BATCH_4_PROBLEMS } from "./batch4-graphs-dp-greedy";
import { BATCH_5_PROBLEMS } from "./batch5-window-bits-tries-heaps";
import { DSA_TOPICS, type ProblemSeedSpec } from "./types";

export const ALL_PROBLEMS: ProblemSeedSpec[] = [
  ...BATCH_1_PROBLEMS,
  ...BATCH_2_PROBLEMS,
  ...BATCH_3_PROBLEMS,
  ...BATCH_4_PROBLEMS,
  ...BATCH_5_PROBLEMS,
];

export { DSA_TOPICS };
