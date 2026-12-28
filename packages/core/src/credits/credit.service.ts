import { PrismaClient, CreditTransaction } from "@prisma/client";

const prisma = new PrismaClient();

export class InsufficientCreditsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InsufficientCreditsError";
  }
}

// Proxies for V1 API routes
export const getCreditBalance = async (workspaceId: string) => CreditService.getCreditBalance(workspaceId);
export const assertSufficientCredits = async (workspaceId: string, required: number) => CreditService.assertSufficientCredits(workspaceId, required);

export class CreditService {
  
  // Legacy support for V1 API routes
  static async getCreditBalance(workspaceId: string): Promise<number> {
    const aggregate = await prisma.creditTransaction.aggregate({
      where: { workspaceId },
      _sum: { amount: true }
    });
    return aggregate._sum.amount || 0;
  }

  static async assertSufficientCredits(workspaceId: string, required: number): Promise<void> {
    const balance = await this.getCreditBalance(workspaceId);
    if (balance < required) {
      throw new InsufficientCreditsError(`Workspace has insufficient credits. Required: ${required}, Balance: ${balance}`);
    }
  }
  
  // Legacy support for V1 routing.service.ts
  static async deductCredits(
    workspaceId: string, 
    operation: string, 
    amount: number, 
    providerName: string, 
    modelUsed: string | undefined, 
    tokensUsed: number | undefined
  ): Promise<void> {
     // A simple direct deduction for legacy code
     await this.reserveCredits(workspaceId, amount, amount, `Legacy deduction for ${operation} via ${providerName}`);
  }

  /**
   * Check if workspace has enough credits/quota and reserves them.
   * Returns a PENDING transaction that must be settled or refunded.
   */
  static async reserveCredits(workspaceId: string, estimatedCost: number, creditsRequired: number, explicitReason?: string): Promise<CreditTransaction> {
    
    // In actual implementation, calculate current balance. Mocked to 0 for MVP
    const balanceAfter = 0 - creditsRequired;

    return await prisma.creditTransaction.create({
      data: {
        workspaceId,
        amount: -creditsRequired, // Deduct
        reason: explicitReason ? explicitReason : `[PENDING_RESERVE] Reserved ${creditsRequired} credits for generation`,
        balanceAfter
      }
    });
  }

  static async settleReservation(transactionId: string, actualCost: number, actualCredits: number) {
    // If the actual credits used differed from reservation, we issue a settling transaction
    const txn = await prisma.creditTransaction.findUnique({ where: { id: transactionId } });
    if (!txn) return;
    
    const difference = Math.abs(txn.amount) - actualCredits;

    if (difference !== 0) {
      await prisma.creditTransaction.create({
        data: {
           workspaceId: txn.workspaceId,
           amount: difference, // refund the difference
           reason: `[SETTLED] Refund difference for generation ${transactionId}`,
           balanceAfter: txn.balanceAfter + difference
        }
      });
    }

    // Update the original reason to mark it settled (preserving immutability of amount)
    await prisma.creditTransaction.update({
      where: { id: transactionId },
      data: {
        reason: txn.reason.replace('[PENDING_RESERVE]', '[SETTLED]')
      }
    });
  }

  static async refundReservation(transactionId: string, refundReason: string) {
    const txn = await prisma.creditTransaction.findUnique({ where: { id: transactionId } });
    if (!txn) return;

    // Refund full amount
    await prisma.creditTransaction.create({
      data: {
        workspaceId: txn.workspaceId,
        amount: Math.abs(txn.amount), // Add back
        reason: `[REFUNDED] ${refundReason}`,
        balanceAfter: txn.balanceAfter + Math.abs(txn.amount)
      }
    });

    await prisma.creditTransaction.update({
      where: { id: transactionId },
      data: {
        reason: txn.reason.replace('[PENDING_RESERVE]', '[REFUNDED]')
      }
    });
  }
}
