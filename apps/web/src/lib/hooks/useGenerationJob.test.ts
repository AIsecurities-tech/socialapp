import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mapGenerationError, runGenerationJob, STATUS_MESSAGES, TIMEOUT_MESSAGE } from "./useGenerationJob";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const fetchMock = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("mapGenerationError", () => {
  it("maps known codes to owner-friendly text", () => {
    expect(mapGenerationError(402, { code: "INSUFFICIENT_CREDITS", error: "x" }, "f").message).toBe("You're out of credits. See Billing.");
    expect(mapGenerationError(403, { code: "FEATURE_DISABLED" }, "f").message).toBe("Image generation is turned off for your workspace.");
    expect(mapGenerationError(503, { code: "QUEUE_UNAVAILABLE" }, "f").message).toBe("Generation is busy. Try again in a minute.");
    expect(mapGenerationError(500, { code: "PROVIDER_NOT_CONFIGURED" }, "f").message).toBe("No AI provider is set up yet. Contact your admin.");
  });
  it("maps 402/403/409/429/5xx by status when there is no known code", () => {
    expect(mapGenerationError(402, {}, "f")).toMatchObject({ message: "You're out of credits. See Billing.", code: "INSUFFICIENT_CREDITS" });
    expect(mapGenerationError(403, { code: "SUBSCRIPTION_PENDING", error: "Waiting for activation." }, "f").message).toBe("Waiting for activation.");
    expect(mapGenerationError(403, {}, "f").message).toBe(STATUS_MESSAGES[403]);
    expect(mapGenerationError(409, { code: "BRAND_REQUIRED", error: "Create a brand before continuing." }, "f").message).toBe("Create a brand before continuing.");
    expect(mapGenerationError(409, {}, "f").message).toBe(STATUS_MESSAGES[409]);
    expect(mapGenerationError(429, { error: "raw limiter text" }, "f")).toMatchObject({ message: STATUS_MESSAGES[429], code: "RATE_LIMITED" });
    expect(mapGenerationError(500, { error: "stack trace" }, "f").message).toBe(STATUS_MESSAGES["5xx"]);
    expect(mapGenerationError(502, {}, "f").message).toBe(STATUS_MESSAGES["5xx"]);
  });
  it("keeps field errors on 400", () => {
    const failure = mapGenerationError(400, { error: "Check it", fields: { objective: ["Too short"] } }, "f");
    expect(failure.fields).toEqual({ objective: ["Too short"] });
  });
});

describe("runGenerationJob", () => {
  it("polls with 1s then growing backoff capped at 3s and returns on SUCCESS", async () => {
    fetchMock.mockResolvedValueOnce(json(202, { jobId: "j1" }));
    fetchMock.mockImplementation(async () => json(200, { job: { id: "j1", status: "RUNNING" } }));
    const seen: string[] = [];
    const promise = runGenerationJob("/api/ai/generate", { a: 1 }, { onStatus: (s) => seen.push(s) });

    await vi.advanceTimersByTimeAsync(999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1); // t=1000: first poll
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1500); // second poll at +1500
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(2250); // third poll at +2250
    expect(fetchMock).toHaveBeenCalledTimes(4);
    await vi.advanceTimersByTimeAsync(3000); // capped at 3000
    expect(fetchMock).toHaveBeenCalledTimes(5);

    fetchMock.mockImplementation(async () => json(200, { job: { id: "j1", status: "SUCCESS" }, post: { id: "p1", variants: [] } }));
    await vi.advanceTimersByTimeAsync(3000);
    const result = await promise;
    expect(result?.post?.id).toBe("p1");
    expect(seen).toContain("working");
    expect(seen.at(-1)).toBe("completed");
  });

  it("rejects with the mapped message on FAILED with PROVIDER_NOT_CONFIGURED", async () => {
    fetchMock.mockResolvedValueOnce(json(202, { jobId: "j2" }));
    fetchMock.mockResolvedValueOnce(json(200, { job: { id: "j2", status: "DEAD_LETTER" }, error: "raw", code: "PROVIDER_NOT_CONFIGURED" }));
    const promise = runGenerationJob("/api/ai/generate", {});
    const assertion = expect(promise).rejects.toMatchObject({ message: "No AI provider is set up yet. Contact your admin." });
    await vi.advanceTimersByTimeAsync(1000);
    await assertion;
  });

  it("maps a FAILED job without a code to GENERATION_FAILED", async () => {
    fetchMock.mockResolvedValueOnce(json(202, { jobId: "j5" }));
    fetchMock.mockResolvedValueOnce(json(200, { job: { id: "j5", status: "FAILED" } }));
    const promise = runGenerationJob("/api/ai/generate", {});
    const assertion = expect(promise).rejects.toMatchObject({ code: "GENERATION_FAILED" });
    await vi.advanceTimersByTimeAsync(1000);
    await assertion;
  });

  it("retries polls on 429/5xx and never treats a missing or unknown state as success", async () => {
    fetchMock.mockResolvedValueOnce(json(202, { jobId: "j6" }));
    fetchMock.mockResolvedValueOnce(json(429, { error: "slow down" }));
    fetchMock.mockResolvedValueOnce(json(500, { code: "JOB_STATUS_FAILED" }));
    fetchMock.mockResolvedValueOnce(json(200, {}));
    fetchMock.mockResolvedValueOnce(json(200, { job: { id: "j6", status: "SOMETHING_ELSE" } }));
    fetchMock.mockResolvedValueOnce(json(200, { job: { id: "j6", status: "SUCCESS" }, post: { id: "p6" } }));
    const seen: string[] = [];
    let settled = false;
    const promise = runGenerationJob("/api/ai/generate", {}, { onStatus: (s) => seen.push(s) }).finally(() => {
      settled = true;
    });
    await vi.advanceTimersByTimeAsync(1000 + 1500 + 2250 + 3000);
    expect(settled).toBe(false);
    expect(seen).not.toContain("completed");
    await vi.advanceTimersByTimeAsync(3000);
    await expect(promise).resolves.toMatchObject({ post: { id: "p6" } });
    expect(seen.at(-1)).toBe("completed");
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it("stops on a non-transient poll error such as 404", async () => {
    fetchMock.mockResolvedValueOnce(json(202, { jobId: "j7" }));
    fetchMock.mockResolvedValueOnce(json(404, { code: "JOB_NOT_FOUND", error: "Generation job not found." }));
    const promise = runGenerationJob("/api/ai/generate", {});
    const assertion = expect(promise).rejects.toMatchObject({ code: "JOB_NOT_FOUND", message: "Generation job not found." });
    await vi.advanceTimersByTimeAsync(1000);
    await assertion;
  });

  it("rejects with start errors without polling", async () => {
    fetchMock.mockResolvedValueOnce(json(402, { code: "INSUFFICIENT_CREDITS", error: "Usage limit reached." }));
    await expect(runGenerationJob("/api/ai/generate", {})).rejects.toMatchObject({ message: "You're out of credits. See Billing." });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("times out after about 3 minutes with a clear message", async () => {
    fetchMock.mockResolvedValueOnce(json(202, { jobId: "j3" }));
    fetchMock.mockImplementation(async () => json(200, { job: { id: "j3", status: "QUEUED" } }));
    const promise = runGenerationJob("/api/ai/generate", {});
    const assertion = expect(promise).rejects.toMatchObject({ message: TIMEOUT_MESSAGE, code: "TIMEOUT" });
    await vi.advanceTimersByTimeAsync(200_000);
    await assertion;
  });

  it("stops polling and resolves null when aborted", async () => {
    fetchMock.mockResolvedValueOnce(json(202, { jobId: "j4" }));
    fetchMock.mockImplementation(async () => json(200, { job: { id: "j4", status: "RUNNING" } }));
    const controller = new AbortController();
    const promise = runGenerationJob("/api/ai/generate", {}, { signal: controller.signal });
    await vi.advanceTimersByTimeAsync(1000);
    const calls = fetchMock.mock.calls.length;
    controller.abort();
    await expect(promise).resolves.toBeNull();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchMock.mock.calls.length).toBe(calls);
  });
});
