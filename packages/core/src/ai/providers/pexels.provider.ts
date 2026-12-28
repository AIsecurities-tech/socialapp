import {
  AIGenerationRequest,
  AIGenerationResult,
  AIProviderAdapter,
  ProviderCapability,
  ProviderError,
  ProviderNotConfiguredError,
} from "../provider.interface";
import { prisma } from "@socialapp/db";

export class PexelsProvider implements AIProviderAdapter {
  readonly name = "Pexels";
  readonly capabilities: ProviderCapability[] = ["IMAGE"];

  static readonly apiKeyEnvVar = "PEXELS_API_KEY";

  private async getApiKey(): Promise<string> {
    const dbKey = await prisma.integrationCredential.findUnique({ where: { key: PexelsProvider.apiKeyEnvVar } });
    const key = dbKey?.value || process.env[PexelsProvider.apiKeyEnvVar];
    if (!key) throw new ProviderNotConfiguredError(this.name, `${PexelsProvider.apiKeyEnvVar} is not set.`);
    return key;
  }

  async healthCheck() {
    const start = Date.now();
    try {
      const apiKey = await this.getApiKey();
      const response = await fetch("https://api.pexels.com/v1/search?query=nature&per_page=1", {
        headers: { Authorization: apiKey },
      });
      return { ok: response.ok, latencyMs: Date.now() - start, error: response.ok ? undefined : `HTTP ${response.status}` };
    } catch (error) {
      return { ok: false, latencyMs: Date.now() - start, error: (error as Error).message };
    }
  }

  async generate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    const start = Date.now();
    const apiKey = await this.getApiKey();

    if (request.operation !== "IMAGE_GENERATION") {
      throw new ProviderError(`Pexels only supports IMAGE_GENERATION, got ${request.operation}`, this.name, false);
    }

    const response = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(request.prompt)}&per_page=1`, {
      headers: { Authorization: apiKey },
    });
    
    if (!response.ok) throw new ProviderError(`Pexels image error ${response.status}`, this.name, response.status >= 500);
    const data = await response.json();
    
    if (!data.photos || data.photos.length === 0) {
      throw new ProviderError(`Pexels returned no results for prompt: ${request.prompt}`, this.name, false);
    }

    return {
      mediaUrl: data.photos[0].src.original,
      providerName: this.name,
      modelUsed: "pexels-search",
      latencyMs: Date.now() - start,
      raw: data,
    };
  }
}
