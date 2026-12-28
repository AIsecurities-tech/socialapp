import {
  AIGenerationRequest,
  AIGenerationResult,
  AIProviderAdapter,
  ProviderCapability,
  ProviderError,
  ProviderNotConfiguredError,
} from "../provider.interface";
import { prisma } from "@socialapp/db";

export class OpenAIProvider implements AIProviderAdapter {
  readonly name = "OpenAI";
  readonly capabilities: ProviderCapability[] = ["TEXT", "VISION", "IMAGE"];

  static readonly apiKeyEnvVar = "OPENAI_API_KEY";

  private async getApiKey(): Promise<string> {
    const dbKey = await prisma.integrationCredential.findUnique({ where: { key: OpenAIProvider.apiKeyEnvVar } });
    const key = dbKey?.value || process.env[OpenAIProvider.apiKeyEnvVar];
    // ProviderNotConfiguredError (not a bare ProviderError) so the router can
    // tell "misconfigured" apart from "tried and failed" and skip retrying.
    if (!key) throw new ProviderNotConfiguredError(this.name, `${OpenAIProvider.apiKeyEnvVar} is not set.`);
    return key;
  }

  async healthCheck() {
    const start = Date.now();
    try {
      const apiKey = await this.getApiKey();
      const response = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      return { ok: response.ok, latencyMs: Date.now() - start, error: response.ok ? undefined : `HTTP ${response.status}` };
    } catch (error) {
      return { ok: false, latencyMs: Date.now() - start, error: (error as Error).message };
    }
  }

  async generate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    const start = Date.now();
    const apiKey = await this.getApiKey();
    if (request.operation === "IMAGE_GENERATION") {
      const response = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: request.model ?? "gpt-image-1",
          prompt: request.prompt,
          size: imageSize(request.metadata?.aspectRatio),
        }),
      });
      if (!response.ok) throw new ProviderError(`OpenAI image error ${response.status}`, this.name, response.status >= 500);
      const data = await response.json();
      return {
        mediaUrl: data.data?.[0]?.url,
        providerName: this.name,
        modelUsed: request.model ?? "gpt-image-1",
        latencyMs: Date.now() - start,
        raw: data,
      };
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: request.model ?? "gpt-4o-mini",
        messages: [{ role: "user", content: request.prompt }],
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? 500,
      }),
    });
    if (!response.ok) throw new ProviderError(`OpenAI text error ${response.status}`, this.name, response.status >= 500);
    const data = await response.json();
    return {
      content: data.choices?.[0]?.message?.content,
      tokensUsed: data.usage?.total_tokens,
      providerName: this.name,
      modelUsed: request.model ?? "gpt-4o-mini",
      latencyMs: Date.now() - start,
      raw: data,
    };
  }
}

function imageSize(ratio: unknown): "1024x1024" | "1024x1536" | "1536x1024" {
  if (ratio === "4:5" || ratio === "9:16") return "1024x1536";
  if (ratio === "16:9") return "1536x1024";
  return "1024x1024";
}
