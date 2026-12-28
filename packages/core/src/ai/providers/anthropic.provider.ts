import {
  AIGenerationRequest,
  AIGenerationResult,
  AIProviderAdapter,
  ProviderCapability,
  ProviderError,
  ProviderNotConfiguredError,
} from "../provider.interface";
import { prisma } from "@socialapp/db";

export class AnthropicProvider implements AIProviderAdapter {
  readonly name = "Anthropic";
  readonly capabilities: ProviderCapability[] = ["TEXT", "VISION"];

  static readonly apiKeyEnvVar = "ANTHROPIC_API_KEY";

  private async getApiKey(): Promise<string> {
    const dbKey = await prisma.integrationCredential.findUnique({ where: { key: AnthropicProvider.apiKeyEnvVar } });
    const key = dbKey?.value || process.env[AnthropicProvider.apiKeyEnvVar];
    // ProviderNotConfiguredError (not a bare ProviderError) so the router can
    // tell "misconfigured" apart from "tried and failed" and skip retrying.
    if (!key) throw new ProviderNotConfiguredError(this.name, `${AnthropicProvider.apiKeyEnvVar} is not set.`);
    return key;
  }

  async healthCheck() {
    const start = Date.now();
    try {
      const apiKey = await this.getApiKey();
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 1, messages: [{ role: "user", content: "ping" }] }),
      });
      return { ok: res.ok, latencyMs: Date.now() - start, error: res.ok ? undefined : `HTTP ${res.status}` };
    } catch (e) {
      return { ok: false, latencyMs: Date.now() - start, error: (e as Error).message };
    }
  }

  async generate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    const start = Date.now();
    const apiKey = await this.getApiKey();
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: request.model ?? "claude-sonnet-4-6",
        max_tokens: request.maxTokens ?? 500,
        messages: [{ role: "user", content: request.prompt }],
      }),
    });
    if (!res.ok) throw new ProviderError(`Anthropic error ${res.status}`, this.name, res.status >= 500);
    const data = await res.json();
    return {
      content: data.content?.[0]?.text,
      tokensUsed: (data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0),
      providerName: this.name,
      modelUsed: request.model ?? "claude-sonnet-4-6",
      latencyMs: Date.now() - start,
      raw: data,
    };
  }
}
