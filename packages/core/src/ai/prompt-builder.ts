import { Brand, BrandKnowledge, ContentType, SocialPlatform } from "@socialapp/db";

interface PromptInput {
  brand: Brand & { knowledge: BrandKnowledge | null };
  contentType: ContentType;
  platform: SocialPlatform;
  objective?: string;
  tone?: string;
  language?: string;
  specialInstructions?: string;
}

/** Builds a provider-neutral caption brief from persisted Brand Brain context
 * and the user's current intent. Every visible form field is represented here. */
export function buildCaptionPrompt({
  brand,
  contentType,
  platform,
  objective,
  tone,
  language,
  specialInstructions,
}: PromptInput): string {
  const wordsToAvoid = brand.knowledge?.wordsToAvoid?.length
    ? `Avoid these words: ${brand.knowledge.wordsToAvoid.join(", ")}.`
    : "";
  const wordsToUse = brand.knowledge?.wordsToUse?.length
    ? `Prefer these words where natural: ${brand.knowledge.wordsToUse.join(", ")}.`
    : "";

  return [
    `Write a ${contentType.toLowerCase()} social media post for ${platform.toLowerCase()}.`,
    `Business: ${brand.name} (${brand.industry ?? "local business"}) in ${brand.location ?? "its market"}.`,
    brand.description ? `About the business: ${brand.description}` : "",
    objective ? `Primary objective: ${objective}.` : "",
    `Brand tone: ${tone ?? brand.tone ?? "friendly and professional"}.`,
    `Target audience: ${brand.targetAudience ?? "local customers"}.`,
    `CTA style: ${brand.ctaStyle ?? "clear and inviting"}.`,
    wordsToUse,
    wordsToAvoid,
    specialInstructions ? `Additional constraints: ${specialInstructions}.` : "",
    `Write in ${language ?? brand.language}. Keep it platform-appropriate, include 2-4 relevant hashtags, and return plain text without markdown.`,
  ]
    .filter(Boolean)
    .join("\n");
}
