import {
  AIGenerationRequest,
  AIGenerationResult,
  AIProviderAdapter,
  ProviderCapability,
  ProviderError,
  ProviderNotConfiguredError,
} from "../provider.interface";
import { prisma } from "@socialapp/db";

export class GroqProvider implements AIProviderAdapter {
  readonly name = "Groq";
  readonly capabilities: ProviderCapability[] = ["TEXT"];

  static readonly apiKeyEnvVar = "GROQ_API_KEY";

  private async getApiKey(): Promise<string> {
    const dbKey = await prisma.integrationCredential.findUnique({ where: { key: GroqProvider.apiKeyEnvVar } });
    const key = dbKey?.value || process.env[GroqProvider.apiKeyEnvVar];
    if (!key) throw new ProviderNotConfiguredError(this.name, `${GroqProvider.apiKeyEnvVar} is not set.`);
    return key;
  }

  async healthCheck() {
    const start = Date.now();
    try {
      const apiKey = await this.getApiKey();
      const response = await fetch("https://api.groq.com/openai/v1/models", {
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
    
    if (request.operation !== "TEXT_GENERATION") {
      throw new ProviderError(`Groq only supports TEXT_GENERATION, got ${request.operation}`, this.name, false);
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: request.model ?? "openai/gpt-oss-20b",
        messages: [{ role: "user", content: request.prompt }],
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? 500,
      }),
    });
    
    if (!response.ok) throw new ProviderError(`Groq text error ${response.status}`, this.name, response.status >= 500);
    const data = await response.json();
    return {
      content: data.choices?.[0]?.message?.content,
      tokensUsed: data.usage?.total_tokens,
      providerName: this.name,
      modelUsed: request.model ?? "openai/gpt-oss-20b",
      latencyMs: Date.now() - start,
      raw: data,
    };
  }
}
