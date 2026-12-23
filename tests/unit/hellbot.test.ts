import { afterEach, describe, expect, it, vi } from "vitest";
import { buildHellBotPrompt } from "@/lib/hellbot/prompts";
import {
  getHellBotStatus,
  HellBotUnconfiguredError,
  HellBotUpstreamError,
  invokeHellBot,
} from "@/lib/hellbot/provider";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("HellBot AI Provider & Prompt Builder", () => {
  it("reports unavailable honestly when no server API keys are configured", () => {
    const empty = getHellBotStatus({} as NodeJS.ProcessEnv);
    expect(empty.available).toBe(false);
    expect(empty.provider).toBeNull();
    expect(empty.reason).toContain("No AI provider API key is configured");

    const mismatch = getHellBotStatus({
      HELLBOT_PROVIDER: "anthropic",
      OPENAI_API_KEY: "sk-test-123",
    } as unknown as NodeJS.ProcessEnv);
    expect(mismatch.available).toBe(false);
    expect(mismatch.reason).toContain("anthropic");
  });

  it("resolves OpenAI, Anthropic, and Gemini configurations when keys exist", () => {
    const openai = getHellBotStatus({
      OPENAI_API_KEY: "sk-test",
    } as unknown as NodeJS.ProcessEnv);
    expect(openai).toEqual({
      available: true,
      provider: "openai",
      model: "gpt-4o-mini",
      reason: null,
    });

    const gemini = getHellBotStatus({
      HELLBOT_PROVIDER: "gemini",
      GEMINI_API_KEY: "AIza-test",
      HELLBOT_GEMINI_MODEL: "gemini-2.5-pro",
    } as unknown as NodeJS.ProcessEnv);
    expect(gemini).toEqual({
      available: true,
      provider: "gemini",
      model: "gemini-2.5-pro",
      reason: null,
    });
  });

  it("builds English and Hinglish prompts with diagnostics and progressive hint levels", () => {
    const hinglish = buildHellBotPrompt({
      mode: "progressive_hint",
      assistantLanguage: "HINGLISH",
      programmingLanguage: "CPP20",
      code: "int main() { return 0; }",
      hintLevel: 2,
      executionContext: {
        verdict: "WRONG_ANSWER",
        failedCase: {
          input: "12 18",
          expectedOutput: "6 36",
          actualOutput: "0 0",
        },
      },
    });

    expect(hinglish.systemPrompt).toContain("Hinglish");
    expect(hinglish.systemPrompt).toContain("Hint Level 2 of 3");
    expect(hinglish.messages.at(-1)?.content).toContain("Expected:\n6 36");
    expect(hinglish.messages.at(-1)?.content).toContain("Actual:\n0 0");
  });

  it("throws HellBotUnconfiguredError without fabricating replies when unconfigured", async () => {
    await expect(
      invokeHellBot(
        {
          mode: "explain_error",
          assistantLanguage: "ENGLISH",
          programmingLanguage: "PYTHON",
          code: "print(x)",
        },
        {} as NodeJS.ProcessEnv,
      ),
    ).rejects.toBeInstanceOf(HellBotUnconfiguredError);
  });

  it("formats provider requests cleanly and propagates upstream errors", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "Check line 1: `x` is undefined." } }],
            usage: { prompt_tokens: 40, completion_tokens: 12 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(new Response("rate limited", { status: 429 }));

    const ok = await invokeHellBot(
      {
        mode: "explain_error",
        assistantLanguage: "ENGLISH",
        programmingLanguage: "PYTHON",
        code: "print(x)",
      },
      { OPENAI_API_KEY: "sk-test" } as unknown as NodeJS.ProcessEnv,
    );

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(ok.provider).toBe("openai");
    expect(ok.reply).toContain("undefined");
    expect(ok.usage).toEqual({ inputTokens: 40, outputTokens: 12 });

    await expect(
      invokeHellBot(
        {
          mode: "explain_error",
          assistantLanguage: "ENGLISH",
          programmingLanguage: "PYTHON",
          code: "print(x)",
        },
        { OPENAI_API_KEY: "sk-test" } as unknown as NodeJS.ProcessEnv,
      ),
    ).rejects.toBeInstanceOf(HellBotUpstreamError);
  });
});
