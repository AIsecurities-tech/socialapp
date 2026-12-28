import {
  AIGenerationRequest,
  AIGenerationResult,
  AIProviderAdapter,
  ProviderCapability,
  ProviderError,
  ProviderNotConfiguredError,
} from "../provider.interface";
import { prisma } from "@socialapp/db";

export class BlackForestLabsProvider implements AIProviderAdapter {
  readonly name = "BlackForestLabs";
  readonly capabilities: ProviderCapability[] = ["IMAGE"];

  static readonly apiKeyEnvVar = "AZURE_OPENAI_API_KEY";

  private async getApiKey(): Promise<string> {
    const dbKey = await prisma.integrationCredential.findUnique({ where: { key: BlackForestLabsProvider.apiKeyEnvVar } });
    const key = dbKey?.value || process.env[BlackForestLabsProvider.apiKeyEnvVar];
    if (!key) throw new ProviderNotConfiguredError(this.name, `${BlackForestLabsProvider.apiKeyEnvVar} is not set.`);
    return key;
  }

  async healthCheck() {
    const start = Date.now();
    try {
      const apiKey = await this.getApiKey();
      const response = await fetch("https://genantigravity.services.ai.azure.com/providers/blackforestlabs/v1/flux-2-pro?api-version=preview", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        // A minimal request to check auth. Flux-2-pro might error on bad prompt but we only care about 401.
        body: JSON.stringify({ prompt: "test", model: "FLUX.2-pro", width: 256, height: 256, n: 1 }),
      });
      return { ok: response.ok || response.status === 400, latencyMs: Date.now() - start, error: response.ok || response.status === 400 ? undefined : `HTTP ${response.status}` };
    } catch (error) {
      return { ok: false, latencyMs: Date.now() - start, error: (error as Error).message };
    }
  }

  async generate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    if (request.operation !== "IMAGE_GENERATION") {
      throw new ProviderError("BlackForestLabs only supports image generation", this.name, false);
    }

    const start = Date.now();
    const apiKey = await this.getApiKey();
    
    // Convert 1:1, 4:5, 16:9 to pixels (FLUX.2-pro expects explicit width/height)
    let width = 1024;
    let height = 1024;
    if (request.metadata?.aspectRatio === "4:5" || request.metadata?.aspectRatio === "9:16") {
      width = 768;
      height = 1024;
    } else if (request.metadata?.aspectRatio === "16:9") {
      width = 1024;
      height = 768;
    }

    const response = await fetch("https://genantigravity.services.ai.azure.com/providers/blackforestlabs/v1/flux-2-pro?api-version=preview", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        prompt: request.prompt,
        model: request.model ?? "FLUX.2-pro",
        width,
        height,
        n: 1,
      }),
    });

    if (!response.ok) throw new ProviderError(`BlackForestLabs image error ${response.status}`, this.name, response.status >= 500);
    const data = await response.json();
    
    const b64 = data.data?.[0]?.b64_json;
    const mediaUrl = b64 ? `data:image/png;base64,${b64}` : undefined;

    return {
      mediaUrl,
      providerName: this.name,
      modelUsed: request.model ?? "FLUX.2-pro",
      latencyMs: Date.now() - start,
      raw: data,
    };
  }
}
