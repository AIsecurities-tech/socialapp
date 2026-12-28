import { NextResponse } from "next/server";

/** Retired duplicate endpoint. Stripe must be configured to send events only
 * to /api/webhooks/stripe, where signatures are verified before processing. */
export async function POST() {
  return NextResponse.json(
    { error: "This webhook endpoint has moved to /api/webhooks/stripe." },
    { status: 410 }
  );
}
