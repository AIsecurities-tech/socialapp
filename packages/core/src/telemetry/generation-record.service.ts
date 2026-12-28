import { PrismaClient, AIGenerationRecord } from "@prisma/client";

const prisma = new PrismaClient();

export interface StartGenerationArgs {
  workspaceId: string;
  userId?: string;
  featureKey: string;
  modelId?: string;
  providerId?: string;
  routingDecision?: string;
  inputReferences?: any;
  estimatedProviderCost: number;
  promptVersionId?: string;
}

export interface CompleteGenerationArgs {
  recordId: string;
  outputReferences?: any;
  latencyMs: number;
  creditsConsumed: number;
  actualProviderCost: number;
}

export class GenerationRecordService {
  /**
   * Initializes an AIGenerationRecord telemetry entry before dispatching to the provider.
   */
  static async startGeneration(args: StartGenerationArgs): Promise<AIGenerationRecord> {
    return await prisma.aIGenerationRecord.create({
      data: {
        workspaceId: args.workspaceId,
        userId: args.userId,
        featureKey: args.featureKey,
        modelId: args.modelId,
        providerId: args.providerId,
        routingDecision: args.routingDecision,
        inputReferences: args.inputReferences || {},
        status: "PENDING",
        estimatedProviderCost: args.estimatedProviderCost,
        promptVersionId: args.promptVersionId || null
      }
    });
  }

  /**
   * Completes a generation record with performance, cost, and usage telemetry.
   */
  static async completeGeneration(args: CompleteGenerationArgs): Promise<AIGenerationRecord> {
    return await prisma.aIGenerationRecord.update({
      where: { id: args.recordId },
      data: {
        status: "SUCCESS",
        outputReferences: args.outputReferences || {},
        latencyMs: args.latencyMs,
        creditsConsumed: args.creditsConsumed,
        actualProviderCost: args.actualProviderCost,
      }
    });
  }

  /**
   * Marks a generation record as failed, capturing the failure reason.
   */
  static async failGeneration(recordId: string, reason: string): Promise<AIGenerationRecord> {
    return await prisma.aIGenerationRecord.update({
      where: { id: recordId },
      data: {
        status: "FAILED",
        failureReason: reason
      }
    });
  }
}
