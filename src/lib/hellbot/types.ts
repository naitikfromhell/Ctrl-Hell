import type { AssistantLanguage, ProgrammingLanguage } from "@prisma/client";

export type HellBotProviderId = "openai" | "anthropic" | "gemini";

export type HellBotMode =
  | "explain_error"
  | "detect_bugs"
  | "progressive_hint"
  | "explain_line_by_line"
  | "optimize"
  | "complexity"
  | "generate_tests"
  | "explain_failed_test"
  | "interview_coach"
  | "free_chat";

export interface HellBotStatus {
  available: boolean;
  provider: HellBotProviderId | null;
  model: string | null;
  reason: string | null;
}

export interface HellBotProblemContext {
  slug: string;
  title: string;
  difficulty: string;
  topics: string[];
  statement: string;
  constraints: string;
  inputFormat: string;
  outputFormat: string;
  timeLimitMs: number;
  memoryLimitMb: number;
  publicCases: Array<{
    input: string;
    expectedOutput: string;
  }>;
}

export interface HellBotExecutionContext {
  verdict?: string | null;
  compileOutput?: string | null;
  runtimeError?: string | null;
  stderr?: string | null;
  failedCase?: {
    input: string;
    expectedOutput?: string | null;
    actualOutput?: string | null;
  } | null;
}

export interface HellBotRequestInput {
  mode: HellBotMode;
  assistantLanguage: AssistantLanguage;
  programmingLanguage: ProgrammingLanguage;
  code: string;
  userMessage?: string;
  hintLevel?: number;
  problemContext?: HellBotProblemContext | null;
  executionContext?: HellBotExecutionContext | null;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}

export interface HellBotResponsePayload {
  reply: string;
  provider: HellBotProviderId;
  model: string;
  assistantLanguage: AssistantLanguage;
  mode: HellBotMode;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
}
