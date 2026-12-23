import { buildHellBotPrompt } from "./prompts";
import type {
  HellBotProviderId,
  HellBotRequestInput,
  HellBotResponsePayload,
  HellBotStatus,
} from "./types";

const DEFAULT_MODELS: Record<HellBotProviderId, string> = {
  openai: "gpt-4o-mini",
  anthropic: "claude-3-5-sonnet-latest",
  gemini: "gemini-2.5-flash",
};

interface ResolvedProviderConfig {
  provider: HellBotProviderId;
  apiKey: string;
  model: string;
}

function getProviderKey(
  provider: HellBotProviderId,
  env: NodeJS.ProcessEnv,
): string {
  if (provider === "openai") return (env.OPENAI_API_KEY ?? "").trim();
  if (provider === "anthropic") return (env.ANTHROPIC_API_KEY ?? "").trim();
  return (env.GEMINI_API_KEY ?? "").trim();
}

function getProviderModel(
  provider: HellBotProviderId,
  env: NodeJS.ProcessEnv,
): string {
  if (provider === "openai") {
    return (env.HELLBOT_OPENAI_MODEL ?? "").trim() || DEFAULT_MODELS.openai;
  }
  if (provider === "anthropic") {
    return (env.HELLBOT_ANTHROPIC_MODEL ?? "").trim() || DEFAULT_MODELS.anthropic;
  }
  return (env.HELLBOT_GEMINI_MODEL ?? "").trim() || DEFAULT_MODELS.gemini;
}

export function resolveHellBotConfig(
  env: NodeJS.ProcessEnv = process.env,
): ResolvedProviderConfig | null {
  const preferredRaw = (env.HELLBOT_PROVIDER ?? "").trim().toLowerCase();
  if (
    preferredRaw === "openai" ||
    preferredRaw === "anthropic" ||
    preferredRaw === "gemini"
  ) {
    const key = getProviderKey(preferredRaw, env);
    if (!key) return null;
    return {
      provider: preferredRaw,
      apiKey: key,
      model: getProviderModel(preferredRaw, env),
    };
  }

  for (const candidate of ["openai", "anthropic", "gemini"] as const) {
    const key = getProviderKey(candidate, env);
    if (key) {
      return {
        provider: candidate,
        apiKey: key,
        model: getProviderModel(candidate, env),
      };
    }
  }

  return null;
}

export function getHellBotStatus(
  env: NodeJS.ProcessEnv = process.env,
): HellBotStatus {
  const preferredRaw = (env.HELLBOT_PROVIDER ?? "").trim().toLowerCase();
  const cfg = resolveHellBotConfig(env);

  if (!cfg) {
    if (
      preferredRaw === "openai" ||
      preferredRaw === "anthropic" ||
      preferredRaw === "gemini"
    ) {
      return {
        available: false,
        provider: null,
        model: null,
        reason: `HELLBOT_PROVIDER is set to "${preferredRaw}", but its corresponding API key is not configured.`,
      };
    }
    return {
      available: false,
      provider: null,
      model: null,
      reason:
        "No AI provider API key is configured (set OPENAI_API_KEY, ANTHROPIC_API_KEY, or GEMINI_API_KEY on the server).",
    };
  }

  return {
    available: true,
    provider: cfg.provider,
    model: cfg.model,
    reason: null,
  };
}

export class HellBotUnconfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HellBotUnconfiguredError";
  }
}

export class HellBotUpstreamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HellBotUpstreamError";
  }
}

export async function invokeHellBot(
  input: HellBotRequestInput,
  env: NodeJS.ProcessEnv = process.env,
): Promise<HellBotResponsePayload> {
  const cfg = resolveHellBotConfig(env);
  if (!cfg) {
    const status = getHellBotStatus(env);
    throw new HellBotUnconfiguredError(
      status.reason ?? "No AI provider configured.",
    );
  }

  const prompt = buildHellBotPrompt(input);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);

  try {
    if (cfg.provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model: cfg.model,
          temperature: 0.35,
          max_tokens: 1400,
          messages: [
            { role: "system", content: prompt.systemPrompt },
            ...prompt.messages,
          ],
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new HellBotUpstreamError(
          `OpenAI provider returned HTTP ${res.status}.`,
        );
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const reply = data.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        throw new HellBotUpstreamError("OpenAI provider returned empty output.");
      }

      return {
        reply,
        provider: cfg.provider,
        model: cfg.model,
        assistantLanguage: input.assistantLanguage,
        mode: input.mode,
        usage: {
          inputTokens: data.usage?.prompt_tokens,
          outputTokens: data.usage?.completion_tokens,
        },
      };
    }

    if (cfg.provider === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": cfg.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: cfg.model,
          max_tokens: 1400,
          system: prompt.systemPrompt,
          messages: prompt.messages,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new HellBotUpstreamError(
          `Anthropic provider returned HTTP ${res.status}.`,
        );
      }

      const data = (await res.json()) as {
        content?: Array<{ type?: string; text?: string }>;
        usage?: { input_tokens?: number; output_tokens?: number };
      };
      const reply = data.content
        ?.filter((c) => c.type === "text" && c.text)
        .map((c) => c.text)
        .join("\n")
        .trim();
      if (!reply) {
        throw new HellBotUpstreamError(
          "Anthropic provider returned empty output.",
        );
      }

      return {
        reply,
        provider: cfg.provider,
        model: cfg.model,
        assistantLanguage: input.assistantLanguage,
        mode: input.mode,
        usage: {
          inputTokens: data.usage?.input_tokens,
          outputTokens: data.usage?.output_tokens,
        },
      };
    }

    // Gemini provider
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: prompt.systemPrompt }] },
        contents: prompt.messages.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 1400,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new HellBotUpstreamError(
        `Gemini provider returned HTTP ${res.status}.`,
      );
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
      };
    };
    const reply = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim();
    if (!reply) {
      throw new HellBotUpstreamError("Gemini provider returned empty output.");
    }

    return {
      reply,
      provider: cfg.provider,
      model: cfg.model,
      assistantLanguage: input.assistantLanguage,
      mode: input.mode,
      usage: {
        inputTokens: data.usageMetadata?.promptTokenCount,
        outputTokens: data.usageMetadata?.candidatesTokenCount,
      },
    };
  } catch (err) {
    if (
      err instanceof HellBotUnconfiguredError ||
      err instanceof HellBotUpstreamError
    ) {
      throw err;
    }
    throw new HellBotUpstreamError(
      err instanceof Error ? err.message : "AI upstream request failed.",
    );
  } finally {
    clearTimeout(timeout);
  }
}
