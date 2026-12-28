import { UnrecoverableError } from "bullmq";

/**
 * Decides whether a worker failure is worth retrying.
 *
 * Retrying a missing API key, a disabled provider, or an invalid tenant context
 * cannot change the outcome — it only delays an honest error and inflates the
 * attempt count. Those failures are terminal on the first attempt.
 */

/** Errors raised by the workers for context that can never become valid. */
const TERMINAL_CODES = [
  "PROVIDER_NOT_CONFIGURED",
  "BRAND_ACCESS_INVALID",
  "SUBSCRIPTION_CONTEXT_INVALID",
  "POST_CONTEXT_INVALID",
  "IMAGE_CONTEXT_INVALID",
  "QUEUE_UNAVAILABLE",
];

export function isTerminalFailure(error: unknown): boolean {
  if (!(error instanceof Error)) return false;

  // Already re-thrown as unrecoverable by a worker.
  if (error.name === "UnrecoverableError") return true;

  // ProviderError carries an explicit retryable flag; honour it when present.
  const retryable = (error as { retryable?: unknown }).retryable;
  if (retryable === false) return true;

  if (error.name === "ProviderNotConfiguredError") return true;

  return TERMINAL_CODES.some((code) => error.message.includes(code));
}

/**
 * Re-throws a terminal failure as BullMQ's UnrecoverableError so the remaining
 * attempts are abandoned immediately.
 *
 * This has to happen inside the processor: by the time the `failed` event fires,
 * BullMQ has already decided whether to schedule another attempt, so calling
 * discard() there is too late to prevent the next retry.
 */
export function rethrowAsUnrecoverableIfTerminal(error: unknown): never {
  if (isTerminalFailure(error) && !(error instanceof UnrecoverableError)) {
    const message = error instanceof Error ? error.message : String(error);
    throw new UnrecoverableError(message);
  }
  throw error;
}

/**
 * Turns an internal failure message into something a client can act on.
 *
 * Provider identities and environment variable names are operator concerns, so
 * they are not echoed to a tenant — the panel's Health screen shows those.
 */
export function clientFacingFailure(message: string): string {
  if (message.includes("PROVIDER_NOT_CONFIGURED")) {
    return "No AI provider is configured for this type of generation, so nothing was produced. An administrator needs to add provider credentials.";
  }
  if (message.includes("SUBSCRIPTION_CONTEXT_INVALID")) {
    return "This workspace's plan changed while the request was queued. Try again.";
  }
  if (message.includes("BRAND_ACCESS_INVALID") || message.includes("POST_CONTEXT_INVALID") || message.includes("IMAGE_CONTEXT_INVALID")) {
    return "The brand or content record for this request is no longer valid.";
  }
  if (message.includes("IMAGE_PROVIDER_RETURNED_NO_MEDIA")) {
    return "The image provider completed without returning an image, so nothing was saved.";
  }
  if (message.includes("All configured providers failed")) {
    return "Every configured AI provider failed for this request. Nothing was saved and no credits were spent.";
  }
  return "Generation failed and nothing was saved.";
}
