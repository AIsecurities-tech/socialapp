"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { resolveLoginDestination } from "@/lib/login-destination";
import { LoginProviders, type ConfiguredProvider } from "./LoginProviders";

const NETWORK_ERROR = "Could not reach the server. Check your connection and try again.";
const SERVER_ERROR = "Something went wrong on our side. Please try again in a moment.";

/** Message for a failed login response: the API's own message when it sent one. */
function failureMessage(status: number, data: unknown): string {
  const apiError = (data as { error?: unknown } | null)?.error;
  if (typeof apiError === "string" && apiError.trim()) return apiError;
  if (status >= 500) return SERVER_ERROR;
  return "Sign in failed. Check your details and try again.";
}

export function LoginForm({ providers = [] }: { providers?: ConfiguredProvider[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bumped on every failure so focus returns to the alert even when the message repeats.
  const [failureCount, setFailureCount] = useState(0);
  const [loading, setLoading] = useState(false);
  // Submit stays disabled until hydrated: an early native submit would put the credentials in the URL.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const alertRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (failureCount > 0) alertRef.current?.focus();
  }, [failureCount]);

  // The OAuth routes redirect back here with a readable reason on failure.
  const oauthError = searchParams.get("error");
  const visibleError = error ?? oauthError;

  function fail(message: string) {
    setError(message);
    setPassword("");
    setLoading(false);
    setFailureCount((count) => count + 1);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    let response: Response;
    try {
      response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      fail(NETWORK_ERROR);
      return;
    }

    const data: unknown = await response.json().catch(() => null);
    if (!response.ok || !data) {
      fail(failureMessage(response.status, data));
      return;
    }
    // Stay in the pending state until the next page takes over.
    router.push(resolveLoginDestination(data as Parameters<typeof resolveLoginDestination>[0], searchParams.get("next")));
  }

  const fieldClass =
    "w-full rounded-lg border border-ink/15 bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-muted/70 transition-colors focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-700/20 aria-[invalid=true]:border-error/60";

  return (
    <>
      <form method="post" onSubmit={submit} aria-busy={loading} className="space-y-5">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={visibleError ? true : undefined}
            aria-describedby={visibleError ? "login-error" : undefined}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            className={fieldClass}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <label htmlFor="password" className="block text-sm font-medium text-ink">
              Password
            </label>
            <Link href="/forgot-password" className="text-sm font-medium text-primary-700 hover:text-primary-900">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              aria-invalid={visibleError ? true : undefined}
              aria-describedby={visibleError ? "login-error" : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              className={`${fieldClass} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-pressed={showPassword}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-ink/5 hover:text-ink"
            >
              {showPassword ? "Hide" : "Show"}
              <span className="sr-only"> password</span>
            </button>
          </div>
        </div>

        {visibleError && (
          <p
            id="login-error"
            ref={alertRef}
            role="alert"
            tabIndex={-1}
            className="rounded-lg border border-error/25 bg-error/10 p-3 text-sm font-medium text-error focus:outline-none focus:ring-2 focus:ring-error/30"
          >
            {visibleError}
          </p>
        )}
        <button
          type="submit"
          disabled={loading || !ready}
          aria-busy={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-700 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-900 disabled:cursor-wait disabled:opacity-70"
        >
          {loading ? "Signing in\u2026" : "Sign in"}
          {!loading && <span aria-hidden="true">{"\u2192"}</span>}
        </button>
      </form>

      <LoginProviders providers={providers} />
    </>
  );
}
