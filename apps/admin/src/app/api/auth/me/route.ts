import { NextResponse } from "next/server";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  try {
    const admin = await requireAdmin();
    return NextResponse.json({ admin });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Session lookup failed." }, { status: 500 });
  }
}
