import { GroqProvider } from "./providers/groq-provider";
import { OpenAIProvider } from "./providers/openai-provider";
import { AIProviderConfigError, type AIProvider } from "./types";

export interface AIProviderConfigStatus {
  configured: boolean;
  provider: string;
  modelConfigured: boolean;
  reason?: string;
}

export function getAIProviderConfigStatus(): AIProviderConfigStatus {
  const provider = (process.env.AI_PROVIDER ?? "groq").trim().toLowerCase();

  if (provider === "groq") {
    const hasKey = Boolean(process.env.GROQ_API_KEY?.trim());
    const hasModel = Boolean(process.env.GROQ_MODEL?.trim());
    if (!hasKey) {
      return {
        configured: false,
        provider,
        modelConfigured: hasModel,
        reason: "GROQ_API_KEY is not set on the server.",
      };
    }
    if (!hasModel) {
      return {
        configured: false,
        provider,
        modelConfigured: false,
        reason: "GROQ_MODEL is not set on the server.",
      };
    }
    return { configured: true, provider, modelConfigured: true };
  }

  if (provider === "openai") {
    const hasKey = Boolean(process.env.OPENAI_API_KEY?.trim());
    const hasModel = Boolean(process.env.OPENAI_MODEL?.trim());
    if (!hasKey) {
      return {
        configured: false,
        provider,
        modelConfigured: hasModel,
        reason: "OPENAI_API_KEY is not set on the server.",
      };
    }
    if (!hasModel) {
      return {
        configured: false,
        provider,
        modelConfigured: false,
        reason: "OPENAI_MODEL is not set on the server.",
      };
    }
    return { configured: true, provider, modelConfigured: true };
  }

  return {
    configured: false,
    provider,
    modelConfigured: false,
    reason: `Unsupported AI_PROVIDER "${provider}". Use "groq" or "openai".`,
  };
}

export function createAIProvider(): AIProvider {
  const status = getAIProviderConfigStatus();
  if (!status.configured) {
    throw new AIProviderConfigError(
      status.reason ?? "AI provider is not configured.",
      "NOT_CONFIGURED",
      503
    );
  }
  if (status.provider === "groq") {
    return new GroqProvider(
      process.env.GROQ_API_KEY ?? "",
      process.env.GROQ_MODEL ?? ""
    );
  }
  return new OpenAIProvider(
    process.env.OPENAI_API_KEY ?? "",
    process.env.OPENAI_MODEL ?? ""
  );
}
