import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma, prisma } from "@socialapp/db";
import { hashPassword } from "@socialapp/core";
import { createClientSession } from "@/lib/session";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { PLAN_REQUIRED_RESPONSE, findReservablePlan, reservePlan } from "@/lib/plan-reservation";
const Schema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  name: z.string().trim().max(120).optional(),
  plan: z.string().max(40).optional(),
}).strict();
/** Signup is paid-only: it provisions user, workspace, owner membership, a first brand and a
 * PENDING_ACTIVATION subscription for the chosen plan in one transaction. No credits are granted;
 * the team activates the workspace after contacting the customer. */
export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check your details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  const { email, password, name, plan: requestedPlan } = parsed.data;
  const plan = await findReservablePlan(requestedPlan);
  if (!plan) return NextResponse.json(PLAN_REQUIRED_RESPONSE, { status: 400 });
  // Registration can be closed from the admin panel. Default open so an older
  // database without the flag row keeps behaving as before.
  const signupOpen = await isFeatureEnabled("client.self_serve_signup", { fallback: true });
  if (!signupOpen) {
    return NextResponse.json(
      { error: "Self-serve registration is currently closed. Contact us to have an account created.", code: "SIGNUP_CLOSED" },
      { status: 403 }
    );
  }
  const passwordHash = await hashPassword(password);
  const workspaceName = name?.trim() || email.split("@")[0];
  try {
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({ data: { email, passwordHash, name } });
      const workspace = await tx.workspace.create({
        data: { name: workspaceName, memberships: { create: { userId: created.id, role: "OWNER" } } },
      });
      await reservePlan(tx, { workspaceId: workspace.id, plan, email, name: workspaceName, source: "email signup" });
      await tx.brand.create({
        data: {
          workspaceId: workspace.id,
          name: workspaceName,
          language: "en",
          knowledge: { create: {} },
        },
      });
      return created;
    });
    await createClientSession({ sub: user.id, email: user.email, role: "OWNER" });
    return NextResponse.json({ userId: user.id, plan: plan.name, status: "PENDING_ACTIVATION" }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Account could not be created." }, { status: 500 });
  }
}
