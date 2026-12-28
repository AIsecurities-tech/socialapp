import { PrismaClient } from "@prisma/client";
import { redis } from "../redis";

const prisma = new PrismaClient();

export interface BusinessContextPayload {
  businessProfile: {
    name: string;
    industry?: string;
    location?: string;
    description?: string;
    website?: string;
  };
  brandIdentity: {
    tone?: string;
    rules?: any;
    wordsToUse?: string[];
    wordsToAvoid?: string[];
    ctaStyle?: string;
    colors?: any;
    language?: string;
    exampleCopy?: string;
  };
  audience: {
    targetAudience?: string;
    targetLocations?: string;
    customerSegments?: string;
    customerProblems?: string;
  };
  products: any[];
  services: any[];
  offers: any[];
  assets: {
    logos: string[];
    images: string[];
    documents: string[];
  };
  marketingPreferences: {
    postStyle?: string;
    hashtagPreferences?: string;
  };
  socialPreferences: {
    platforms: string[];
  };
}

export class BusinessContextService {
  /**
   * Retrieves the canonical business context for a workspace.
   * Tolerates missing data gracefully to support partial setup.
   */
  static async getContext(workspaceId: string): Promise<BusinessContextPayload> {
    const cacheKey = `business_context:${workspaceId}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as BusinessContextPayload;
      } catch (e) {
        // ignore parse error and re-fetch
      }
    }

    const brand = await prisma.brand.findFirst({
      where: { workspaceId },
      include: {
        knowledge: true,
        assets: true,
        products: true,
        socialAccounts: true
      }
    });

    if (!brand) {
      const emptyContext: BusinessContextPayload = {
        businessProfile: { name: "Unnamed Business" },
        brandIdentity: {},
        audience: {},
        products: [],
        services: [],
        offers: [],
        assets: { logos: [], images: [], documents: [] },
        marketingPreferences: {},
        socialPreferences: { platforms: [] }
      };
      await redis.setex(cacheKey, 300, JSON.stringify(emptyContext));
      return emptyContext;
    }

    const knowledge = brand.knowledge;
    const services = Array.isArray(knowledge?.services) ? knowledge.services : [];
    const offers = Array.isArray(knowledge?.offers) ? knowledge.offers : [];
    const rules = knowledge?.brandRules || {} as any;

    const { StorageService } = await import("../storage/storage.service");

    const logoKeys = brand.assets.filter(a => a.type === 'logo').map(a => a.url);
    const imageKeys = brand.assets.filter(a => a.type === 'image').map(a => a.url);
    const documentKeys = brand.assets.filter(a => a.type === 'document').map(a => a.url);

    const logos = await Promise.all(logoKeys.map(k => StorageService.getPresignedUrl(k)));
    const images = await Promise.all(imageKeys.map(k => StorageService.getPresignedUrl(k)));
    const documents = await Promise.all(documentKeys.map(k => StorageService.getPresignedUrl(k)));

    const activePlatforms = brand.socialAccounts
      .filter(a => a.status === 'CONNECTED' || a.status === 'MOCK')
      .map(a => a.platform);

    const result: BusinessContextPayload = {
      businessProfile: {
        name: brand.name,
        industry: brand.industry || undefined,
        location: brand.location || undefined,
        description: brand.description || undefined,
        website: brand.website || undefined
      },
      brandIdentity: {
        tone: brand.tone || undefined,
        rules,
        wordsToUse: knowledge?.wordsToUse || [],
        wordsToAvoid: knowledge?.wordsToAvoid || [],
        ctaStyle: brand.ctaStyle || undefined,
        colors: brand.colors || undefined,
        language: brand.language || undefined,
        exampleCopy: rules.exampleCopy || undefined
      },
      audience: {
        targetAudience: brand.targetAudience || undefined,
        targetLocations: rules.targetLocations || undefined,
        customerSegments: rules.customerSegments || undefined,
        customerProblems: rules.customerProblems || undefined
      },
      products: brand.products.map(p => ({
        name: p.name,
        description: p.description,
        price: p.price,
        currency: p.currency,
        url: p.url,
        imageUrl: p.imageUrl
      })),
      services,
      offers,
      assets: {
        logos,
        images,
        documents
      },
      marketingPreferences: {
        postStyle: rules.postStyle || undefined,
        hashtagPreferences: rules.hashtagPreferences || undefined
      },
      socialPreferences: {
        platforms: Array.from(new Set(activePlatforms))
      }
    };

    await redis.setex(cacheKey, 300, JSON.stringify(result));
    return result;
  }

  /**
   * Invalidates the business context cache for a given workspace.
   */
  static async invalidateCache(workspaceId: string): Promise<void> {
    await redis.del(`business_context:${workspaceId}`);
  }

  /**
   * Helper to format the context into a string block for injection into LLM System Prompts.
   */
  static async getContextString(workspaceId: string): Promise<string> {
    const ctx = await this.getContext(workspaceId);
    
    let prompt = `[BUSINESS CONTEXT]\n`;
    prompt += `Name: ${ctx.businessProfile.name}\n`;
    if (ctx.businessProfile.industry) prompt += `Industry: ${ctx.businessProfile.industry}\n`;
    if (ctx.businessProfile.description) prompt += `Description: ${ctx.businessProfile.description}\n`;
    
    if (ctx.audience.targetAudience || ctx.audience.targetLocations || ctx.audience.customerSegments || ctx.audience.customerProblems) {
      prompt += `\n[TARGET AUDIENCE]\n`;
      if (ctx.audience.targetAudience) prompt += `General: ${ctx.audience.targetAudience}\n`;
      if (ctx.audience.targetLocations) prompt += `Locations: ${ctx.audience.targetLocations}\n`;
      if (ctx.audience.customerSegments) prompt += `Segments: ${ctx.audience.customerSegments}\n`;
      if (ctx.audience.customerProblems) prompt += `Problems/Needs: ${ctx.audience.customerProblems}\n`;
    }

    prompt += `\n[BRAND VOICE & IDENTITY]\n`;
    if (ctx.brandIdentity.tone) prompt += `Tone: ${ctx.brandIdentity.tone}\n`;
    if (ctx.brandIdentity.language) prompt += `Language: ${ctx.brandIdentity.language}\n`;
    if (ctx.brandIdentity.wordsToUse?.length) prompt += `Keywords to include: ${ctx.brandIdentity.wordsToUse.join(", ")}\n`;
    if (ctx.brandIdentity.wordsToAvoid?.length) prompt += `Keywords to AVOID: ${ctx.brandIdentity.wordsToAvoid.join(", ")}\n`;
    if (ctx.brandIdentity.ctaStyle) prompt += `CTA Style: ${ctx.brandIdentity.ctaStyle}\n`;
    if (ctx.brandIdentity.colors) prompt += `Brand Colors: ${JSON.stringify(ctx.brandIdentity.colors)}\n`;
    if (ctx.brandIdentity.exampleCopy) prompt += `Example Copy (Mimic this style):\n${ctx.brandIdentity.exampleCopy}\n`;

    if (ctx.marketingPreferences.postStyle || ctx.marketingPreferences.hashtagPreferences) {
      prompt += `\n[MARKETING PREFERENCES]\n`;
      if (ctx.marketingPreferences.postStyle) prompt += `Post Style: ${ctx.marketingPreferences.postStyle}\n`;
      if (ctx.marketingPreferences.hashtagPreferences) prompt += `Hashtags: ${ctx.marketingPreferences.hashtagPreferences}\n`;
    }

    if (ctx.products.length > 0) {
       prompt += `\n[PRODUCTS]\n`;
       ctx.products.forEach(p => {
          prompt += `- ${p.name}`;
          if (p.price) prompt += ` (${p.price} ${p.currency})`;
          if (p.description) prompt += `: ${p.description}`;
          if (p.imageUrl) prompt += ` (Image: ${p.imageUrl})`;
          prompt += `\n`;
       });
    }

    if (ctx.services.length > 0) {
       prompt += `\n[SERVICES]\n`;
       prompt += JSON.stringify(ctx.services, null, 2) + "\n";
    }

    if (ctx.offers.length > 0) {
      prompt += `\n[ACTIVE OFFERS]\n`;
      prompt += JSON.stringify(ctx.offers, null, 2) + "\n";
    }

    if (ctx.socialPreferences.platforms.length > 0) {
      prompt += `\n[PRIMARY PLATFORMS]\n${ctx.socialPreferences.platforms.join(", ")}\n`;
    }

    return prompt;
  }
}
