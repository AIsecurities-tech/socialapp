import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";

const Schema = z
  .object({
    type: z.enum(["CONTACT", "DEMO"]),
    name: z.string().trim().min(2, "Enter your name.").max(120),
    email: z.string().trim().email("Enter a valid email address.").max(200),
    company: z.string().trim().max(160).optional().or(z.literal("")),
    website: z.string().trim().url("Enter a full URL including https://").max(300).optional().or(z.literal("")),
    message: z.string().trim().max(2000).optional().or(z.literal("")),
  })
  .strict()
  .refine((value) => value.type === "DEMO" || (value.message && value.message.trim().length >= 10), {
    message: "Tell us a little about what you need (at least 10 characters).",
    path: ["message"],
  });

// Lightweight in-process abuse guard for an unauthenticated public endpoint.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 5;
const submissions = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (submissions.get(key) ?? []).filter((at) => now - at < RATE_LIMIT_WINDOW_MS);
  recent.push(now);
  submissions.set(key, recent);
  if (submissions.size > 5000) submissions.clear();
  return recent.length > RATE_LIMIT_MAX;
}

/** Public Contact Us / Book Demo intake. Submissions are validated and
 * persisted so an operator can action them; nothing is silently discarded. */
export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the highlighted fields and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const clientKey =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  if (isRateLimited(clientKey)) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a minute and try again.", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  try {
    const { type, name, email, company, website, message } = parsed.data;
    const request = await prisma.contactRequest.create({
      data: {
        type,
        name,
        email: email.toLowerCase(),
        company: company || null,
        website: website || null,
        message: message || null,
      },
      select: { id: true, type: true, createdAt: true },
    });

    return NextResponse.json(
      {
        ok: true,
        id: request.id,
        message:
          type === "DEMO"
            ? "Demo request received. We'll be in touch at the email you provided."
            : "Message received. We'll reply at the email you provided.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Your message could not be submitted. Please try again shortly." },
      { status: 500 }
    );
  }
}
