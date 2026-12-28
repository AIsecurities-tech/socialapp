import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { loginHeadingFor } from "./login-heading";
import { listProviderStatuses } from "@/lib/oauth-providers";
import { LoginForm } from "./LoginForm";

export const metadata = {
  title: "Sign in",
  description: "Sign in to your SocialApp workspace.",
};

const HEADER_ACTIONS = (
  <>
    <Link
      href="/#pricing"
      className="rounded-lg px-3.5 py-2 text-sm font-medium text-white/85 transition-colors hover:text-white"
    >
      See plans
    </Link>
    <Link
      href="/signup"
      className="rounded-lg border border-white/35 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
    >
      Create account
    </Link>
  </>
);

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  // Only configured providers reach the client, and only their id and label.
  const providers = listProviderStatuses()
    .filter((provider) => provider.available)
    .map(({ id, label }) => ({ id, label }));
  return (
    <AuthShell headerActions={HEADER_ACTIONS}>
      <div className="rounded-2xl border border-white/30 bg-white p-6 shadow-2xl shadow-black/30 sm:p-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.7rem]">
            {loginHeadingFor(next)}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Enter your email and password to continue.
          </p>
        </div>
        <Suspense fallback={<div className="flex h-64 items-center justify-center text-sm text-ink-muted">Loading...</div>}>
          <LoginForm providers={providers} />
        </Suspense>
        <p className="mt-6 border-t border-ink/10 pt-5 text-center text-sm text-ink-muted">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-semibold text-primary-700 hover:text-primary-900">
            Create one
          </Link>
        </p>
      </div>
      <p className="mt-4 text-center text-xs leading-relaxed text-white/80">
        Trouble signing in?{" "}
        <Link href="/forgot-password" className="font-medium text-white underline underline-offset-2">
          Reset your password
        </Link>{" "}
        or{" "}
        <Link href="/#contact" className="font-medium text-white underline underline-offset-2">
          contact us
        </Link>
        .
      </p>
    </AuthShell>
  );
}
