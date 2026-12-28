import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export class PromptService {
  /**
   * Fetches the active prompt version for a given template key.
   * Interpolates variables provided in the dictionary.
   */
  static async getPrompt(
    templateKey: string,
    variables: Record<string, string>
  ): Promise<{ promptText: string; promptVersionId: string | null }> {
    const template = await prisma.promptTemplate.findUnique({
      where: { key: templateKey },
      include: {
        versions: {
          where: { isActive: true },
          orderBy: { versionNumber: "desc" },
          take: 1
        }
      }
    });

    const activeVersion = template?.versions[0];

    if (!activeVersion) {
      // Fallback if no active version is configured
      return {
        promptVersionId: null,
        promptText: this.fallbackPrompt(templateKey, variables)
      };
    }

    let finalSystemPrompt = activeVersion.systemPrompt || "";
    let finalUserPrompt = activeVersion.userPrompt || "";

    // Replace variables in format {{key}}
    for (const [k, v] of Object.entries(variables)) {
      const regex = new RegExp(`{{\\s*${k}\\s*}}`, "g");
      finalSystemPrompt = finalSystemPrompt.replace(regex, v);
      finalUserPrompt = finalUserPrompt.replace(regex, v);
    }

    const promptText = `${finalSystemPrompt}\n\n${finalUserPrompt}`.trim();

    return {
      promptVersionId: activeVersion.id,
      promptText
    };
  }

  private static fallbackPrompt(templateKey: string, variables: Record<string, string>): string {
    const context = variables.businessContextString || "";
    const goal = variables.goal || "Engage audience and drive conversion";
    const inputs = variables.inputs || "{}";

    let p = `You are an expert AI Marketing Manager.\n${context}\n`;
    p += `\nTask: Generate highly engaging, business-aware content for a ${templateKey} campaign.\n`;
    p += `Goal: ${goal}\n`;
    p += `User Inputs: ${inputs}\n`;
    p += `\nRequirements:\n`;
    p += `- Include a strong CTA.\n`;
    p += `- Include 15+ highly relevant hashtags.\n`;
    p += `- Ensure the tone strictly matches the Brand Identity.\n`;
    return p;
  }
}
