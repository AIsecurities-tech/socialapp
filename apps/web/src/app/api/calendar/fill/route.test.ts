import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";

vi.mock("@socialapp/db", () => ({
  prisma: { job: { count: vi.fn() } },
}));

vi.mock("@socialapp/core", () => {
  class InsufficientCreditsError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "InsufficientCreditsError";
    }
  }
  return {
    assertSufficientCredits: vi.fn(),
    InsufficientCreditsError,
    QUEUE_NAMES: { AI_GENERATION: "ai-generation" },
  };
});

vi.mock("@/lib/api-auth", async () => {
  const { NextResponse } = await import("next/server");
  class ApiAccessError extends Error {
    constructor(
      public readonly status: number,
      public readonly code: string,
      message: string
    ) {
      super(message);
    }
  }
  return {
    ApiAccessError,
    requireWorkspaceContext: vi.fn(),
    // Same behaviour as the real helper: pass ApiAccessError through as { error, code } with its status.
    apiAccessErrorResponse: (error: unknown) =>
      error instanceof ApiAccessError
        ? NextResponse.json({ error: error.message, code: error.code }, { status: error.status })
        : null,
  };
});

vi.mock("@/lib/enqueue-generation", () => {
  class QueueUnavailableError extends Error {
    constructor() {
      super("Queue unavailable");
    }
  }
  return { enqueuePostGeneration: vi.fn(), QueueUnavailableError };
});

import { POST } from "./route";
import { prisma } from "@socialapp/db";
import { assertSufficientCredits, InsufficientCreditsError } from "@socialapp/core";
import { ApiAccessError, requireWorkspaceContext } from "@/lib/api-auth";
import { enqueuePostGeneration, QueueUnavailableError } from "@/lib/enqueue-generation";

type Context = Awaited<ReturnType<typeof requireWorkspaceContext>>;

const editorContext: Context = {
  userId: "user_1",
  role: "EDITOR" as Context["role"],
  workspaceId: "ws_1",
  workspaceName: "Workspace",
  brandId: "brand_1",
  brandName: "Brand",
  planId: "plan_1",
};

const request = (body: unknown = { brandId: "brand_1" }) =>
  ({ json: async () => body }) as unknown as NextRequest;

async function call(body?: unknown) {
  const res = await POST(request(body));
  return { status: res.status, json: await res.json() };
}

describe("POST /api/calendar/fill", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireWorkspaceContext).mockResolvedValue(editorContext);
    vi.mocked(prisma.job.count).mockResolvedValue(0 as never);
    vi.mocked(assertSufficientCredits).mockResolvedValue(undefined as never);
    vi.mocked(enqueuePostGeneration).mockResolvedValue(undefined as never);
  });

  it("queues both drafts and reports full success", async () => {
    const { status, json } = await call();

    expect(status).toBe(200);
    expect(json).toEqual({ filled: 2, requested: 2, creditCost: 2, contentPath: "/dashboard/content" });
    expect(requireWorkspaceContext).toHaveBeenCalledWith("brand_1");
    expect(assertSufficientCredits).toHaveBeenCalledWith("ws_1", 2);
    expect(enqueuePostGeneration).toHaveBeenCalledTimes(2);
    expect(enqueuePostGeneration).toHaveBeenCalledWith(
      expect.objectContaining({ workspaceId: "ws_1", brandId: "brand_1", planId: "plan_1" })
    );
  });

  it("returns 402 when credits are short and enqueues nothing", async () => {
    vi.mocked(assertSufficientCredits).mockRejectedValue(new InsufficientCreditsError("short"));

    const { status, json } = await call();

    expect(status).toBe(402);
    expect(json).toMatchObject({ code: "INSUFFICIENT_CREDITS", filled: 0, requested: 2, creditCost: 2 });
    expect(enqueuePostGeneration).not.toHaveBeenCalled();
  });

  it("returns 403 for a read-only VIEWER and enqueues nothing", async () => {
    vi.mocked(requireWorkspaceContext).mockResolvedValue({ ...editorContext, role: "VIEWER" as Context["role"] });

    const { status, json } = await call();

    expect(status).toBe(403);
    expect(json).toMatchObject({ code: "EDITOR_REQUIRED", filled: 0 });
    expect(assertSufficientCredits).not.toHaveBeenCalled();
    expect(enqueuePostGeneration).not.toHaveBeenCalled();
  });

  it("returns 409 when an earlier fill is still running", async () => {
    vi.mocked(prisma.job.count).mockResolvedValue(1 as never);

    const { status, json } = await call();

    expect(status).toBe(409);
    expect(json).toMatchObject({ code: "FILL_IN_PROGRESS", filled: 0, contentPath: "/dashboard/content" });
    expect(prisma.job.count).toHaveBeenCalledWith({
      where: expect.objectContaining({ workspaceId: "ws_1", status: { in: ["QUEUED", "RUNNING"] } }),
    });
    expect(assertSufficientCredits).not.toHaveBeenCalled();
    expect(enqueuePostGeneration).not.toHaveBeenCalled();
  });

  it("returns 409 when the workspace has no plan", async () => {
    vi.mocked(requireWorkspaceContext).mockResolvedValue({ ...editorContext, planId: "" });

    const { status, json } = await call();

    expect(status).toBe(409);
    expect(json).toMatchObject({ code: "PLAN_REQUIRED", filled: 0 });
    expect(enqueuePostGeneration).not.toHaveBeenCalled();
  });

  it("reports a partial fill without retrying when the second enqueue fails", async () => {
    vi.mocked(enqueuePostGeneration)
      .mockResolvedValueOnce(undefined as never)
      .mockRejectedValueOnce(new QueueUnavailableError());

    const { status, json } = await call();

    expect(status).toBe(503);
    expect(json).toMatchObject({ code: "PARTIAL_FILL", filled: 1, requested: 2, contentPath: "/dashboard/content" });
    expect(enqueuePostGeneration).toHaveBeenCalledTimes(2);
  });

  it("reports filled:0 when the first enqueue fails", async () => {
    vi.mocked(enqueuePostGeneration).mockRejectedValueOnce(new Error("boom"));

    const { status, json } = await call();

    expect(status).toBe(500);
    expect(json).toMatchObject({ code: "FILL_START_FAILED", filled: 0, requested: 2 });
    expect(enqueuePostGeneration).toHaveBeenCalledTimes(1);
  });

  it("returns 503 QUEUE_UNAVAILABLE when the queue is down before anything is queued", async () => {
    vi.mocked(enqueuePostGeneration).mockRejectedValueOnce(new QueueUnavailableError());

    const { status, json } = await call();

    expect(status).toBe(503);
    expect(json).toMatchObject({ code: "QUEUE_UNAVAILABLE", filled: 0 });
    expect(enqueuePostGeneration).toHaveBeenCalledTimes(1);
  });

  it.each([
    [403, "BRAND_ACCESS_DENIED"],
    [409, "ONBOARDING_REQUIRED"],
  ])("passes access errors through (%i %s)", async (httpStatus, code) => {
    vi.mocked(requireWorkspaceContext).mockRejectedValue(new ApiAccessError(httpStatus, code, "denied"));

    const { status, json } = await call();

    expect(status).toBe(httpStatus);
    expect(json).toEqual({ error: "denied", code });
    expect(enqueuePostGeneration).not.toHaveBeenCalled();
  });
});
