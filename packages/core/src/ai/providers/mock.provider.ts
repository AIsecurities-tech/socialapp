import { AIGenerationRequest, AIGenerationResult, AIProviderAdapter, ProviderCapability } from "../provider.interface";

const CAPTION_BANK = [
  "New week, new specials — come taste what everyone's talking about. 🍽️",
  "Your Monday deserves a treat. Swing by today and see why locals keep coming back.",
  "We put the care in every detail so you don't have to think twice. Book now.",
  "Small business, big heart. Here's what's cooking this week.",
  "Limited slots this week — don't miss out on our latest offer.",
];

const HASHTAG_BANK = ["#smallbusiness", "#local", "#shopsmall", "#comeby", "#weeklyspecial", "#community"];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Mock provider — implements the full AIProviderAdapter contract with
 * deterministic-ish, zero-cost, zero-network responses. This is what keeps
 * spec §36 ("platform must work without paid API credentials") true.
 */
export class MockProvider implements AIProviderAdapter {
  readonly name = "Mock";
  readonly capabilities: ProviderCapability[] = ["TEXT", "VISION", "IMAGE", "VIDEO", "VOICE"];

  async healthCheck() {
    return { ok: true, latencyMs: 5 };
  }

  async generate(request: AIGenerationRequest): Promise<AIGenerationResult> {
    const start = Date.now();
    // simulate realistic latency so UI loading states are visible
    await new Promise((r) => setTimeout(r, 250 + Math.random() * 400));

    switch (request.operation) {
      case "IMAGE_GENERATION":
        return {
          mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(request.prompt).slice(0, 40)}/1080/1080`,
          providerName: this.name,
          modelUsed: "mock-image-v1",
          latencyMs: Date.now() - start,
        };
      case "VIDEO_GENERATION":
        return {
          mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(request.prompt).slice(0, 40)}/1080/1920`,
          content: "Mock reel storyboard: Hook (0-3s) -> Value (3-12s) -> CTA (12-15s).",
          providerName: this.name,
          modelUsed: "mock-video-v1",
          latencyMs: Date.now() - start,
        };
      case "TRANSLATION":
        return {
          content: `[${request.language ?? "translated"}] ${request.prompt}`,
          providerName: this.name,
          modelUsed: "mock-translate-v1",
          latencyMs: Date.now() - start,
        };
      default:
        return {
          content: `${pick(CAPTION_BANK)} ${pick(HASHTAG_BANK)} ${pick(HASHTAG_BANK)}`,
          tokensUsed: 42,
          providerName: this.name,
          modelUsed: "mock-text-v1",
          latencyMs: Date.now() - start,
        };
    }
  }
}
