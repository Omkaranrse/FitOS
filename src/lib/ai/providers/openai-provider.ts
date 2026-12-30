import {
  AIProviderConfigError,
  type AIChatMessageInput,
  type AIProvider,
  type AIProviderResponse,
} from "../types";

interface OpenAIResponsesPayload {
  model?: string;
  output_text?: string;
  output?: Array<{
    content?: Array<{ type?: string; text?: string }>;
  }>;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
  };
}

/**
 * Server-side OpenAI Responses API adapter using native fetch.
 * - Never exposes OPENAI_API_KEY to clients.
 * - Enforces request timeout via AbortController.
 * - Does not invent a model name; requires OPENAI_MODEL to be configured.
 */
export class OpenAIProvider implements AIProvider {
  readonly name = "openai";

  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey: string, model: string) {
    if (!apiKey.trim()) {
      throw new AIProviderConfigError(
        "OPENAI_API_KEY is not configured. Add it to .env.local to enable live AI coaching.",
        "NOT_CONFIGURED",
        503
      );
    }
    if (!model.trim()) {
      throw new AIProviderConfigError(
        "OPENAI_MODEL is not configured. Specify an available model identifier in .env.local.",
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
      const input = params.messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          instructions: params.systemPrompt,
          input,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new AIProviderConfigError(
          "The AI provider could not complete this request right now.",
          "UPSTREAM_ERROR",
          502
        );
      }

      const data = (await res.json()) as OpenAIResponsesPayload;
      const text =
        data.output_text ??
        data.output
          ?.flatMap((item) => item.content ?? [])
          .filter((c) => c.type === "output_text" && typeof c.text === "string")
          .map((c) => c.text)
          .join("\n")
          .trim() ??
        "";

      if (!text) {
        throw new AIProviderConfigError(
          "The AI provider returned an empty response.",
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
              inputTokens: data.usage.input_tokens,
              outputTokens: data.usage.output_tokens,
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
        "Unable to reach the configured AI provider.",
        "UPSTREAM_ERROR",
        502
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
