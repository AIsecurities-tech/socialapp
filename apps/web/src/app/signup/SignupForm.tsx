"use client";
import { useState } from "react";
import { SocialSignIn } from "@/components/auth/SocialSignIn";

export interface SignupPlanOption {
  /** Lower-case plan name sent to the API and used in ?plan=. */
  value: string;
  label: string;
  credits: number;
  inr: string;
  usd: string | null;
}

export function SignupForm({ plans, initialPlan }: { plans: SignupPlanOption[]; initialPlan: string }) {
  const [plan, setPlan] = useState(initialPlan);
  const [reserved, setReserved] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, plan }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        // Surface the first field error when the server sent one, since
        // "Check your details" alone does not say which detail.
        const fieldError =
          data.fields && typeof data.fields === "object"
            ? (Object.values(data.fields as Record<string, string[]>)[0]?.[0] ?? null)
            : null;
        setError(fieldError ?? (typeof data.error === "string" ? data.error : "Account could not be created."));
        return;
      }
      setReserved(true);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }
  const fieldClass =
    "w-full rounded-lg border border-ink/15 bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-muted/70 transition-colors focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-700/20";
  if (reserved) {
    return (
      <div role="status" className="rounded-xl border border-success/30 bg-success/10 p-5 text-sm text-ink">
        <p className="font-semibold">Your workspace is reserved. Our team will contact you to activate it.</p>
        <p className="mt-2 text-ink-muted">
          <a href="/activation-pending" className="font-semibold text-primary-700 underline">
            See what happens next
          </a>{" or "}
          <a href="/contact" className="font-semibold text-primary-700 underline">
            contact us
          </a>
          .
        </p>
      </div>
    );
  }
  return (
    <>
      <form onSubmit={submit} className="space-y-5">
        <fieldset>
          <legend className="mb-2 block text-sm font-medium text-ink">Plan</legend>
          {plans.length === 0 && (
            <p className="text-sm text-error">No plans are available right now. Please contact us.</p>
          )}
          <div className="grid gap-2 sm:grid-cols-3">
            {plans.map((option) => (
              <label
                key={option.value}
                className={`cursor-pointer rounded-lg border p-3 text-sm transition-colors focus-within:ring-2 focus-within:ring-primary-700/40 ${
                  plan === option.value
                    ? "border-primary-700 bg-primary-50 ring-2 ring-primary-700/20"
                    : "border-ink/15 bg-surface hover:border-primary-500"
                }`}
              >
                <input
                  type="radio"
                  name="plan"
                  value={option.value}
                  checked={plan === option.value}
                  onChange={() => setPlan(option.value)}
                  className="sr-only"
                />
                <span className="block font-semibold text-ink">{option.label}</span>
                <span className="mt-1 block text-xs text-ink">{option.inr}</span>
                {option.usd && <span className="block text-xs text-ink-muted">{option.usd}</span>}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-ink">
            Full name
          </label>
          <input
            id="name"
            name="name"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Jane Doe"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink">
            Work email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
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
        {error && (
          <div role="alert" className="rounded-lg border border-error/25 bg-error/10 p-3 text-sm font-medium text-error">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={loading || !plan}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent py-3 text-sm font-semibold text-white shadow-sm transition-[filter] hover:brightness-110 disabled:cursor-wait disabled:opacity-55"
        >
          {loading ? "Reserving workspace..." : "Reserve workspace"}
          {!loading && <span aria-hidden="true">&rarr;</span>}
        </button>
      </form>
      <SocialSignIn mode="signup" plan={plan} />
    </>
  );
}
