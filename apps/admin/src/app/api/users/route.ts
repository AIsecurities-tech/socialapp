import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const query = req.nextUrl.searchParams.get("q")?.trim().slice(0, 100);
    const where = query
      ? { OR: [{ email: { contains: query, mode: "insensitive" as const } }, { name: { contains: query, mode: "insensitive" as const } }] }
      : undefined;
    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          isDisabled: true,
          mustResetPassword: true,
          createdAt: true,
          memberships: {
            select: {
              role: true,
              workspace: {
                select: {
                  id: true,
                  name: true,
                  isSuspended: true,
                  subscription: { select: { plan: { select: { name: true } } } },
                  brands: { select: { name: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    return NextResponse.json({
      total,
      truncated: total > users.length,
      users: users.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        isDisabled: user.isDisabled,
        mustResetPassword: user.mustResetPassword,
        createdAt: user.createdAt,
        workspaces: user.memberships.map((membership) => ({
          id: membership.workspace.id,
          name: membership.workspace.name,
          role: membership.role,
          isSuspended: membership.workspace.isSuspended,
          plan: membership.workspace.subscription?.plan.name ?? "—",
          brands: membership.workspace.brands.map((brand) => brand.name),
        })),
      })),
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Users could not be loaded." }, { status: 500 });
  }
}
