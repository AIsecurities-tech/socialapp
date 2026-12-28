import {
  AIGenerationRequest,
  AIGenerationResult,
  AIProviderAdapter,
  ProviderCapability,
  ProviderError,
  ProviderNotConfiguredError,
} from "../provider.interface";
import { prisma } from "@socialapp/db";

export class AzureOpenAIProvider implements AIProviderAdapter {
  readonly name = "AzureOpenAI";
  readonly capabilities: ProviderCapability[] = ["TEXT", "VISION", "IMAGE"];

  static readonly apiKeyEnvVar = "AZURE_OPENAI_API_KEY";
  static readonly endpointEnvVar = "AZURE_OPENAI_ENDPOINT";

  private async getConfig(): Promise<{ key: string; endpoint: string }> {
    const [dbKey, dbEndpoint] = await Promise.all([
      prisma.integrationCredential.findUnique({ where: { key: AzureOpenAIProvider.apiKeyEnvVar } }),
      prisma.integrationCredential.findUnique({ where: { key: AzureOpenAIProvider.endpointEnvVar } })
    ]);
    const key = dbKey?.value || process.env[AzureOpenAIProvider.apiKeyEnvVar];
    let endpoint = dbEndpoint?.value || process.env[AzureOpenAIProvider.endpointEnvVar];
    
    if (!key) throw new ProviderNotConfiguredError(this.name, `${AzureOpenAIProvider.apiKeyEnvVar} is not set.`);
    if (!endpoint) throw new ProviderNotConfiguredError(this.name, `${AzureOpenAIProvider.endpointEnvVar} is not set.`);
    
    // Ensure endpoint has no trailing slash
    endpoint = endpoint.replace(/\/$/, "");
    
    return { key, endpoint };
  }

  async healthCheck() {
    const start = Date.now();
    try {
      // Azure doesn't have a standard /models endpoint for health checking easily across all deployments,
      // so we can try a simple request to a likely deployment or just return true if env vars are present.
      // But let's verify a dummy request to the API base to see if it responds with auth error (401) or 404 (valid auth).
      const { endpoint, key } = await this.getConfig();
      const response = await fetch(`${endpoint}/openai/deployments?api-version=2024-02-15-preview`, {
        headers: { "api-key": key },
      });
      return { ok: response.ok || response.status === 404, latencyMs: Date.now() - start, error: (response.ok || response.status === 404) ? undefined : `HTTP ${response.status}` };
    } catch (error) {
      return { ok: false, latencyMs: Date.now() - start, error: (error as Error).message };
    }
  }

  async generate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    const start = Date.now();
    const { endpoint, key } = await this.getConfig();
    
    if (request.operation === "IMAGE_GENERATION") {
      const deployment = request.model ?? "dall-e-3"; // standard Azure deployment name for image gen
      const url = `${endpoint}/openai/deployments/${deployment}/images/generations?api-version=2024-02-15-preview`;
      
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "api-key": key },
        body: JSON.stringify({
          prompt: request.prompt,
          size: imageSize(request.metadata?.aspectRatio),
          n: 1,
        }),
      });
      
      if (!response.ok) throw new ProviderError(`Azure OpenAI image error ${response.status}`, this.name, response.status >= 500);
      const data = await response.json();
      return {
        mediaUrl: data.data?.[0]?.url,
        providerName: this.name,
        modelUsed: deployment,
        latencyMs: Date.now() - start,
        raw: data,
      };
    }

    const deployment = request.model ?? "gpt-4o-mini"; // Standard Azure text deployment name
    const url = `${endpoint}/openai/deployments/${deployment}/chat/completions?api-version=2024-02-15-preview`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": key },
      body: JSON.stringify({
        messages: [{ role: "user", content: request.prompt }],
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? 500,
      }),
    });
    
    if (!response.ok) throw new ProviderError(`Azure OpenAI text error ${response.status}`, this.name, response.status >= 500);
    const data = await response.json();
    return {
      content: data.choices?.[0]?.message?.content,
      tokensUsed: data.usage?.total_tokens,
      providerName: this.name,
      modelUsed: deployment,
      latencyMs: Date.now() - start,
      raw: data,
    };
  }
}

function imageSize(ratio: unknown): "1024x1024" | "1024x1792" {
  if (ratio === "4:5" || ratio === "9:16") return "1024x1792";
  return "1024x1024";
}
