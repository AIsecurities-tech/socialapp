import { AIProviderAdapter, ProviderNotConfiguredError } from "./provider.interface";
import { MockProvider } from "./providers/mock.provider";
import { OpenAIProvider } from "./providers/openai.provider";
import { AnthropicProvider } from "./providers/anthropic.provider";
import { ReplicateProvider } from "./providers/replicate.provider";
import { GroqProvider } from "./providers/groq.provider";
import { PexelsProvider } from "./providers/pexels.provider";
import { AzureOpenAIProvider } from "./providers/azure-openai.provider";

import { BlackForestLabsProvider } from "./providers/blackforestlabs.provider";

const productionRegistry: Record<string, AIProviderAdapter> = {
  OpenAI: new OpenAIProvider(),
  Anthropic: new AnthropicProvider(),
  Replicate: new ReplicateProvider(),
  Groq: new GroqProvider(),
  Pexels: new PexelsProvider(),
  AzureOpenAI: new AzureOpenAIProvider(),
  BlackForestLabs: new BlackForestLabsProvider(),
};
const mock = new MockProvider();

/** Mock output is available only to an explicitly opted-in test process. It is
 * never a development or production fallback and can never consume credits. */
export function isDemoMode(): boolean {
  return process.env.NODE_ENV === "test" && process.env.ALLOW_MOCK_PROVIDERS === "true";
}

export function getAdapter(providerName: string): AIProviderAdapter {
  if (providerName === "Mock") {
    if (isDemoMode()) return mock;
    throw new ProviderNotConfiguredError("Mock", "Mock output is disabled outside explicit tests.");
  }

  const adapter = productionRegistry[providerName];
  if (!adapter) {
    throw new ProviderNotConfiguredError(providerName, `No adapter is registered for ${providerName}.`);
  }
  return adapter;
}

export function listRegisteredProviderNames(): string[] {
  return isDemoMode() ? [...Object.keys(productionRegistry), "Mock"] : Object.keys(productionRegistry);
}
