import { GroqProvider } from "./packages/core/src/ai/providers/groq.provider";
import { PexelsProvider } from "./packages/core/src/ai/providers/pexels.provider";
import { AzureOpenAIProvider } from "./packages/core/src/ai/providers/azure-openai.provider";

async function testProviders() {
  console.log("Testing Groq...");
  try {
    const groq = new GroqProvider();
    const result = await groq.generate({
      operation: "TEXT_GENERATION",
      prompt: "Say hello world!",
    });
    console.log("Groq Result:", result.content);
  } catch (err) {
    console.error("Groq Error:", err);
  }

  console.log("\nTesting Pexels...");
  try {
    const pexels = new PexelsProvider();
    const result2 = await pexels.generate({
      operation: "IMAGE_GENERATION",
      prompt: "mountain landscape",
    });
    console.log("Pexels Result:", result2.mediaUrl);
  } catch (err) {
    console.error("Pexels Error:", err);
  }
}

testProviders();
