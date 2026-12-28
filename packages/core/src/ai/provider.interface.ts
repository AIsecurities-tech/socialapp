export type ProviderCapability = "TEXT" | "VISION" | "IMAGE" | "VIDEO" | "VOICE";

export type OperationType =
  | "TEXT_GENERATION"
  | "IMAGE_GENERATION"
  | "VIDEO_GENERATION"
  | "VOICE_GENERATION"
  | "TRANSLATION"
  | "AI_ANALYSIS";

export interface AIGenerationRequest {
  operation: OperationType;
  prompt: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  language?: string;
  metadata?: Record<string, unknown>;
}

export interface AIGenerationResult {
  content?: string;
  mediaUrl?: string;
  tokensUsed?: number;
  raw?: unknown;
  providerName: string;
  modelUsed: string;
  latencyMs: number;
}

export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly providerName: string,
    public readonly retryable: boolean = true,
    public readonly cause?: unknown
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export class ProviderNotConfiguredError extends ProviderError {
  readonly code = "PROVIDER_NOT_CONFIGURED";

  constructor(providerName: string, detail?: string) {
    super(
      `PROVIDER_NOT_CONFIGURED: ${detail ?? `No usable adapter is configured for ${providerName}.`}`,
      providerName,
      false
    );
    this.name = "ProviderNotConfiguredError";
  }
}

export interface AIProviderAdapter {
  readonly name: string;
  readonly capabilities: ProviderCapability[];
  healthCheck(): Promise<{ ok: boolean; latencyMs: number; error?: string }>;
  generate(request: AIGenerationRequest): Promise<AIGenerationResult>;
}
