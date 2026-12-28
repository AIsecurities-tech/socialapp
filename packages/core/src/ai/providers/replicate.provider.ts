import Replicate from "replicate";
import {
  AIGenerationRequest,
  AIGenerationResult,
  AIProviderAdapter,
  ProviderCapability,
  ProviderError,
  ProviderNotConfiguredError,
} from "../provider.interface";
import { prisma } from "@socialapp/db";

export class ReplicateProvider implements AIProviderAdapter {
  readonly name = "Replicate";
  readonly capabilities: ProviderCapability[] = ["IMAGE", "VIDEO"];

  static readonly apiKeyEnvVar = "REPLICATE_API_TOKEN";

  /**
   * Resolved per call rather than in the constructor.
   *
   * The registry builds adapters at module load, which can happen before the
   * environment is fully populated. Reading the token lazily means a key added
   * later is picked up without a restart, and the "not configured" state is
   * always decided against the current environment.
   */
  private async getClient(): Promise<Replicate> {
    const dbKey = await prisma.integrationCredential.findUnique({ where: { key: ReplicateProvider.apiKeyEnvVar } });
    const token = dbKey?.value || process.env[ReplicateProvider.apiKeyEnvVar];
    if (!token) {
      throw new ProviderNotConfiguredError(this.name, `${ReplicateProvider.apiKeyEnvVar} is not set.`);
    }
    return new Replicate({ auth: token });
  }

  async healthCheck(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
    const start = Date.now();
    try {
      const client = await this.getClient();
      await client.models.get("stability-ai", "sdxl");
      return { ok: true, latencyMs: Date.now() - start };
    } catch (error) {
      return { ok: false, latencyMs: Date.now() - start, error: (error as Error).message };
    }
  }

  async generate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    const replicate = await this.getClient();
    if (request.operation !== "IMAGE_GENERATION") {
      throw new ProviderError(`Operation ${request.operation} not supported by Replicate provider`, this.name, false);
    }

    const start = Date.now();
    const model = request.model ?? "stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b";
    const dimensions = imageDimensions(request.metadata?.aspectRatio);

    try {
      const output = await replicate.run(model as `${string}/${string}:${string}`, {
        input: {
          prompt: request.prompt,
          ...dimensions,
          refine: "expert_ensemble_refiner",
          scheduler: "K_EULER",
          num_outputs: 1,
          guidance_scale: 7.5,
          apply_watermark: false,
          high_noise_frac: 0.8,
          negative_prompt: "blurry, low quality, watermark, signature, unreadable text",
          num_inference_steps: 25,
        },
      });
      const mediaUrl = Array.isArray(output) ? output[0] : (output as unknown as string);
      if (!mediaUrl) throw new Error("No image URL returned from Replicate");

      return {
        mediaUrl,
        providerName: this.name,
        modelUsed: model,
        latencyMs: Date.now() - start,
        raw: output,
      };
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw new ProviderError((error as Error).message, this.name, true, error);
    }
  }
}

function imageDimensions(ratio: unknown): { width: number; height: number } {
  switch (ratio) {
    case "4:5":
      return { width: 768, height: 960 };
    case "9:16":
      return { width: 576, height: 1024 };
    case "16:9":
      return { width: 1024, height: 576 };
    default:
      return { width: 1024, height: 1024 };
  }
}
