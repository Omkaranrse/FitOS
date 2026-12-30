import {
  AIProviderConfigError,
  type AIChatMessageInput,
  type AIProvider,
  type AIProviderResponse,
} from "../types";

interface GroqChatCompletionResponse {
  model?: string;
  choices?: Array<{
    message?: {
      role?: string;
      content?: string;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

/**
 * Server-side Groq Chat Completions adapter (OpenAI-compatible REST endpoint).
 * - Never exposes GROQ_API_KEY to clients.
 * - Enforces request timeout via AbortController.
 * - Requires explicit GROQ_MODEL configuration.
 */
export class GroqProvider implements AIProvider {
  readonly name = "groq";

  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey: string, model: string) {
    if (!apiKey.trim()) {
      throw new AIProviderConfigError(
        "GROQ_API_KEY is not configured. Add it to .env.local to enable live AI coaching.",
        "NOT_CONFIGURED",
        503
      );
    }
    if (!model.trim()) {
      throw new AIProviderConfigError(
        "GROQ_MODEL is not configured. Specify a supported Groq model in .env.local.",
        "INVALID_CONFIG",
        503
      );
    }
    this.apiKey = apiKey.trim();
    this.model = model.trim();
  }

  async generateResponse(params: {
    systemPrompt: string;
    messages: AIChatMessageInput[];
    timeoutMs?: number;
  }): Promise<AIProviderResponse> {
    const controller = new AbortController();
    const timeoutMs = params.timeoutMs ?? 20_000;
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const messages = [
        { role: "system", content: params.systemPrompt },
        ...params.messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
      ];

      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          temperature: 0.4,
          max_tokens: 1200,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        if (res.status === 429) {
          throw new AIProviderConfigError(
            "Groq rate limit reached. Please wait a moment and try again.",
            "UPSTREAM_ERROR",
            429
          );
        }
        if (res.status === 401 || res.status === 403) {
          throw new AIProviderConfigError(
            "Groq authentication failed. Verify GROQ_API_KEY in .env.local.",
            "INVALID_CONFIG",
            502
          );
        }
        if (res.status === 404) {
          throw new AIProviderConfigError(
            "Configured GROQ_MODEL was not found or is unavailable for this account.",
            "INVALID_CONFIG",
            502
          );
        }
        throw new AIProviderConfigError(
          "Groq AI provider could not complete this request right now.",
          "UPSTREAM_ERROR",
          502
        );
      }

      const data = (await res.json()) as GroqChatCompletionResponse;
      const text = data.choices?.[0]?.message?.content?.trim() ?? "";

      if (!text) {
        throw new AIProviderConfigError(
          "Groq AI provider returned an empty response.",
          "UPSTREAM_ERROR",
          502
        );
      }

      return {
        content: text,
        model: data.model ?? this.model,
        provider: this.name,
        usage: data.usage
          ? {
              inputTokens: data.usage.prompt_tokens,
              outputTokens: data.usage.completion_tokens,
              totalTokens: data.usage.total_tokens,
            }
          : undefined,
      };
    } catch (err) {
      if (err instanceof AIProviderConfigError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new AIProviderConfigError(
          "The AI request timed out. Please try again.",
          "TIMEOUT",
          504
        );
      }
      throw new AIProviderConfigError(
        "Unable to reach Groq AI provider.",
        "UPSTREAM_ERROR",
        502
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
