import { AzureOpenAIProvider } from "./packages/core/src/ai/providers/azure-openai.provider";

async function main() {
  const provider = new AzureOpenAIProvider();
  
  try {
    const res = await provider.generate({
      operation: "IMAGE_GENERATION",
      prompt: "Burger King advertisement",
      metadata: { aspectRatio: "1:1" }
    });
    console.dir(res, { depth: null });
  } catch (err) {
    console.error("AzureOpenAI failed:", err);
  }
}
main();
