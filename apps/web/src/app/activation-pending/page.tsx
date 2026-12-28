import Link from "next/link";
import { prisma } from "@socialapp/db";
import { getClientSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Activation pending" };

export default async function ActivationPendingPage() {
  const session = await getClientSession();
  const membership = session
    ? await prisma.membership.findFirst({
        where: { userId: session.sub },
        orderBy: { createdAt: "asc" },
        select: { workspace: { select: { name: true, subscription: { select: { status: true, plan: { select: { name: true } } } } } } },
      })
    : null;
  const subscription = membership?.workspace.subscription;
  const planName = subscription?.plan.name;
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
      <h1 className="font-display text-3xl font-semibold text-ink">Your workspace is reserved</h1>
      <p className="mt-4 text-ink-muted">
        {planName ? (
          <>
            We have reserved the <strong className="text-ink">{planName[0] + planName.slice(1).toLowerCase()}</strong> plan
            for {membership?.workspace.name}.
          </>
        ) : (
          "We have reserved your workspace."
        )}{" "}
        Our team will contact you to activate it. Until then, content generation and publishing stay unavailable.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/contact" className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110">
          Contact us
        </Link>
        <Link href="/login" className="rounded-lg border border-ink/15 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-ink/5">
          Sign in
        </Link>
      </div>
    </main>
  );
}
