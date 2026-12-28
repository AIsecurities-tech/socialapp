import { NextResponse } from "next/server";
import { listProviderStatuses } from "@/lib/oauth-providers";

/**
 * Read at request time, never prerendered.
 *
 * Availability is derived from `process.env`, which Next cannot see as an input.
 * Without this the handler gets statically cached on first compile and keeps
 * serving that snapshot — so adding credentials later would leave the buttons
 * stuck as "not configured", and removing them would leave dead buttons enabled.
 */
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Which social sign-in buttons the login screen may offer.
 *
 * Public by design — it exposes only provider names, an availability boolean, a
 * human-readable reason, and the *names* of missing environment variables. No
 * secret, and no value of any variable, is returned.
 */
export async function GET() {
  const providers = listProviderStatuses();
  return NextResponse.json({
    providers,
    anyAvailable: providers.some((provider) => provider.available),
  });
}
