import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { getClientSession } from "@/lib/session";

export async function GET() {
  const session = await getClientSession();
  if (!session) return NextResponse.json({ user: null }, { status: 200 });

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: { memberships: { include: { workspace: { include: { brands: true, subscription: { include: { plan: true } } } } } } },
  });
  if (!user) return NextResponse.json({ user: null });

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      mustResetPassword: user.mustResetPassword,
      workspaces: user.memberships.map((m) => ({
        id: m.workspace.id,
        name: m.workspace.name,
        role: m.role,
        isSuspended: m.workspace.isSuspended,
        plan: m.workspace.subscription?.plan?.name ?? "No plan",
        brandId: m.workspace.brands[0]?.id ?? null,
      })),
    },
  });
}
