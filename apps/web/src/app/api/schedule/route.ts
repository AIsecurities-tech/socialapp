import { NextResponse } from "next/server";
import { z } from "zod";
import { ScheduleService } from "@socialapp/core/src/publishing/schedule.service";
import { requireWorkspaceContext, apiAccessErrorResponse } from "@/lib/api-auth";

const Schema = z
  .object({
    action: z.enum(["schedule", "cancel"]),
    postVariantId: z.string().min(1),
    scheduledAt: z.string().datetime().optional(),
  })
  .strict();

/**
 * ScheduleService signals failure with sentinel Error messages. Those strings
 * are internal: a cross-tenant variant id previously surfaced as a raw
 * 500 "UNAUTHORIZED_WORKSPACE" body. The mutation was always correctly refused,
 * but the status code was wrong and the internal sentinel leaked to the caller.
 *
 * Ownership failures are reported as 404 with a neutral message, matching
 * requireOwnedPost's deliberate non-disclosure. State-machine refusals are 409.
 */
function mapServiceError(error: unknown): NextResponse {
  const message = error instanceof Error ? error.message : "";

  // Foreign workspace, or an id that does not exist (findUniqueOrThrow -> P2025).
  if (message === "UNAUTHORIZED_WORKSPACE" || (error as { code?: string })?.code === "P2025") {
    return NextResponse.json({ error: "Content not found.", code: "POST_NOT_FOUND" }, { status: 404 });
  }
  if (message === "CANNOT_SCHEDULE_ALREADY_PUBLISHED") {
    return NextResponse.json(
      { error: "This content has already been published.", code: "INVALID_TRANSITION" },
      { status: 409 }
    );
  }
  if (message === "CANNOT_SCHEDULE_IN_PAST") {
    return NextResponse.json(
      { error: "Schedule time must be in the future.", code: "INVALID_TRANSITION" },
      { status: 409 }
    );
  }
  if (message.startsWith("CANNOT_CANCEL_JOB_IN_STATE_")) {
    return NextResponse.json(
      { error: "This publication is already in progress and cannot be cancelled.", code: "INVALID_TRANSITION" },
      { status: 409 }
    );
  }

  console.error("POST /api/schedule failed", error);
  return NextResponse.json({ error: "The schedule could not be updated." }, { status: 500 });
}

export async function POST(req: Request) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide an action and a content variant.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { action, postVariantId, scheduledAt } = parsed.data;

  try {
    const context = await requireWorkspaceContext();

    if (action === "schedule") {
      if (!scheduledAt) {
        return NextResponse.json({ error: "scheduledAt is required to schedule content." }, { status: 400 });
      }
      await ScheduleService.scheduleVariant(context.workspaceId, postVariantId, new Date(scheduledAt));
      return NextResponse.json({ success: true, status: "SCHEDULED" });
    }

    await ScheduleService.cancelSchedule(context.workspaceId, postVariantId);
    return NextResponse.json({ success: true, status: "REVIEW" });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return mapServiceError(error);
  }
}
