"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type GenerationStatus = "idle" | "queued" | "working" | "completed" | "failed";

export interface GenerationVariant {
  id: string;
  platform: string;
  caption: string | null;
  hashtags: string[];
  language: string;
  isSelected: boolean;
}

export interface GenerationMedia {
  id: string;
  url: string;
  provider: string | null;
}

export interface GenerationResult {
  job?: { id: string; status: "QUEUED" | "RUNNING" | "SUCCESS" | "FAILED" | "DEAD_LETTER"; attempts?: number };
  post?: { id: string; variants?: GenerationVariant[]; media?: GenerationMedia[] } | null;
  error?: string;
  code?: string;
}

export interface GenerationFailure {
  message: string;
  code?: string;
  /** Zod field errors from a 400, keyed by request field. */
  fields?: Record<string, string[]>;
}

export const POLL_START_MS = 1000;
export const POLL_CAP_MS = 3000;
export const POLL_TIMEOUT_MS = 180_000;

const CODE_MESSAGES: Record<string, string> = {
  INSUFFICIENT_CREDITS: "You're out of credits. See Billing.",
  FEATURE_DISABLED: "Image generation is turned off for your workspace.",
  QUEUE_UNAVAILABLE: "Generation is busy. Try again in a minute.",
  PROVIDER_NOT_CONFIGURED: "No AI provider is set up yet. Contact your admin.",
  GENERATION_FAILED: "Generation failed without creating anything. Try again.",
  AUTH_REQUIRED: "Your session has ended. Sign in again to continue.",
  SESSION_INVALID: "Your session has ended. Sign in again to continue.",
};

/** Used when the server gives no usable code or message for a status. */
export const STATUS_MESSAGES = {
  401: "Your session has ended. Sign in again to continue.",
  403: "You don't have permission to do this in this workspace.",
  409: "Finish setting up your workspace before generating.",
  429: "Too many requests at once. Wait a moment and try again.",
  "5xx": "Something went wrong on our side. Try again in a minute.",
} as const;

export const TIMEOUT_MESSAGE =
  "This is taking longer than expected. Your request may still finish. Check the content library in a few minutes, or try again.";

/**
 * Maps an API error response to a message a business owner can act on.
 * Precedence: known code → (403/409) the server's own access message → status default → fallback.
 */
export function mapGenerationError(status: number, data: unknown, fallback: string): GenerationFailure {
  const body = (data && typeof data === "object" ? data : {}) as { error?: unknown; code?: unknown; fields?: unknown };
  const code = typeof body.code === "string" ? body.code : undefined;
  const serverMessage = typeof body.error === "string" && body.error.trim() ? body.error : undefined;
  if (status === 400) {
    const fields = body.fields && typeof body.fields === "object" ? (body.fields as Record<string, string[]>) : undefined;
    return { message: serverMessage ?? "Check the highlighted details and try again.", code, fields };
  }
  const known = code ? CODE_MESSAGES[code] : undefined;
  if (known) return { message: known, code };
  switch (true) {
    case status === 401:
      return { message: STATUS_MESSAGES[401], code };
    case status === 402:
      return { message: CODE_MESSAGES.INSUFFICIENT_CREDITS, code: code ?? "INSUFFICIENT_CREDITS" };
    // Access errors (pending subscription, suspended workspace, missing brand) carry specific, safe text.
    case status === 403:
      return { message: serverMessage ?? STATUS_MESSAGES[403], code };
    case status === 409:
      return { message: serverMessage ?? STATUS_MESSAGES[409], code };
    case status === 429:
      return { message: STATUS_MESSAGES[429], code: code ?? "RATE_LIMITED" };
    case status === 503:
      return { message: CODE_MESSAGES.QUEUE_UNAVAILABLE, code };
    case status >= 500:
      return { message: STATUS_MESSAGES["5xx"], code };
    default:
      return { message: serverMessage ?? fallback, code };
  }
}

/** Maps a job that ended FAILED / DEAD_LETTER. Never reported as success. */
export function mapJobFailure(data: unknown): GenerationFailure {
  const body = (data && typeof data === "object" ? data : {}) as { code?: unknown };
  const code = typeof body.code === "string" ? body.code : "GENERATION_FAILED";
  return { message: CODE_MESSAGES[code] ?? CODE_MESSAGES.GENERATION_FAILED, code };
}

/** Status codes on a poll that mean "try the poll again", not "the job failed". */
function isTransientPollStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

export interface RunOptions {
  signal?: AbortSignal;
  onStatus?: (status: GenerationStatus, jobId?: string) => void;
  timeoutMs?: number;
}

class AbortedError extends Error {}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new AbortedError());
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new AbortedError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * POSTs a generation request, then polls the job until it ends.
 * Resolves with the final payload; rejects with a GenerationFailure.
 * Resolves `null` when aborted.
 */
export async function runGenerationJob(
  endpoint: string,
  body: unknown,
  { signal, onStatus, timeoutMs = POLL_TIMEOUT_MS }: RunOptions = {}
): Promise<GenerationResult | null> {
  try {
    onStatus?.("queued");
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
      });
    } catch (error) {
      if (signal?.aborted) throw new AbortedError();
      throw { message: "We couldn't reach the server. Check your connection and try again." } satisfies GenerationFailure;
    }
    const started = (await response.json().catch(() => ({}))) as { jobId?: string };
    if (!response.ok || !started.jobId) {
      throw mapGenerationError(response.status, started, "Generation could not be started.");
    }
    const jobId = started.jobId;
    onStatus?.("queued", jobId);

    const deadline = Date.now() + timeoutMs;
    let delay = POLL_START_MS;
    for (;;) {
      await sleep(delay, signal);
      if (Date.now() > deadline) throw { message: TIMEOUT_MESSAGE, code: "TIMEOUT" } satisfies GenerationFailure;
      let poll: Response;
      try {
        poll = await fetch(`/api/ai/jobs/${encodeURIComponent(jobId)}`, { cache: "no-store", signal });
      } catch {
        if (signal?.aborted) throw new AbortedError();
        // A dropped poll is retried until the deadline.
        delay = Math.min(delay * 1.5, POLL_CAP_MS);
        continue;
      }
      const data = (await poll.json().catch(() => ({}))) as GenerationResult;
      if (!poll.ok) {
        if (isTransientPollStatus(poll.status)) {
          delay = Math.min(delay * 1.5, POLL_CAP_MS);
          continue;
        }
        throw mapGenerationError(poll.status, data, "We couldn't load the status of your request.");
      }
      const state = data.job?.status;
      // Only an explicit SUCCESS from the server counts as completed.
      if (state === "SUCCESS") {
        onStatus?.("completed", jobId);
        return data;
      }
      if (state === "FAILED" || state === "DEAD_LETTER") {
        throw mapJobFailure(data);
      }
      // RUNNING → working; QUEUED, missing or unknown → still queued.
      onStatus?.(state === "RUNNING" ? "working" : "queued", jobId);
      delay = Math.min(delay * 1.5, POLL_CAP_MS);
    }
  } catch (error) {
    if (error instanceof AbortedError) return null;
    throw error;
  }
}

/** Submit a generation request and follow the job to the end. Cancels on unmount. */
export function useGenerationJob() {
  const [status, setStatus] = useState<GenerationStatus>("idle");
  const [jobId, setJobId] = useState<string | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<GenerationFailure | null>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  /**
   * Stops following the current job and returns to idle. The server-side job is not
   * cancelled and may still finish; `jobId` is kept so the UI can point to it.
   */
  const cancel = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setStatus("idle");
  }, []);

  /** Cancels any job being followed and clears everything. */
  const reset = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setStatus("idle");
    setJobId(null);
    setResult(null);
    setError(null);
  }, []);

  const submit = useCallback(async (endpoint: string, body: unknown): Promise<GenerationResult | null> => {
    controller.current?.abort();
    const mine = new AbortController();
    controller.current = mine;
    setError(null);
    setResult(null);
    setJobId(null);
    setStatus("queued");
    try {
      const data = await runGenerationJob(endpoint, body, {
        signal: mine.signal,
        onStatus: (next, id) => {
          if (mine.signal.aborted) return;
          if (id) setJobId(id);
          // "completed" is set below together with the result.
          if (next !== "completed") setStatus(next);
        },
      });
      if (mine.signal.aborted || !data) return null;
      setResult(data);
      setStatus("completed");
      return data;
    } catch (caught) {
      if (mine.signal.aborted) return null;
      const failure =
        caught && typeof caught === "object" && "message" in caught
          ? (caught as GenerationFailure)
          : { message: "Generation failed. Try again." };
      setError(failure);
      setStatus("failed");
      return null;
    }
  }, []);

  return { status, jobId, result, error, submit, cancel, reset };
}
