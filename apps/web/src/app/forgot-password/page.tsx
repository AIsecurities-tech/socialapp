"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [demoLink, setDemoLink] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const data = await res.json();
    setLoading(false);
    setSent(true);
    if (data.demoResetLink) setDemoLink(data.demoResetLink);
  }

  return (
    <main className="flex min-h-screen bg-surface">
      {/* Left Column: Form */}
      <div className="flex w-full flex-col justify-center px-8 md:w-1/2 md:px-16 lg:px-24">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" className="mb-12 inline-block font-display text-xl font-medium tracking-tight">
            SocialMediaApp
          </Link>
          
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Reset password</h1>
          <p className="mt-2 text-ink-muted">Enter your email and we&apos;ll send you a link to reset your password.</p>
          
          {!sent ? (
            <form onSubmit={submit} className="mt-8 space-y-5">
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-muted">Email address</label>
                <input 
                  className="w-full rounded-xl border border-ink/10 bg-white/50 px-4 py-3 text-ink transition-colors focus:border-accent focus:bg-white focus:outline-none focus:ring-1 focus:ring-accent" 
                  type="email" 
                  placeholder="you@company.com" 
                  required 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                />
              </div>
              
              <button 
                disabled={loading} 
                className="mt-2 w-full rounded-xl bg-ink py-3.5 text-sm font-medium text-surface shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Sending link…" : "Send reset link"}
              </button>
            </form>
          ) : (
            <div className="mt-8 space-y-4">
              <div className="rounded-xl border border-accent/20 bg-accent/5 p-6 text-center text-sm text-ink">
                <p>If an account exists for <span className="font-medium">{email}</span>, a reset link has been sent.</p>
              </div>
              {demoLink && (
                <div className="rounded-xl bg-ink/5 p-4 text-xs">
                  <p className="mb-2 font-medium text-ink">Developer Mode: No email provider configured.</p>
                  <p className="mb-2 text-ink-muted">Use this link directly to bypass email sending:</p>
                  <a href={demoLink} className="break-all text-accent hover:underline">{demoLink}</a>
                </div>
              )}
            </div>
          )}
          
          <div className="mt-8 text-center text-sm text-ink-muted">
            Remembered your password?{" "}
            <Link href="/login" className="font-medium text-accent hover:text-accent-dark">
              Sign in
            </Link>
          </div>
        </div>
      </div>
      
      {/* Right Column: Visual */}
      <div className="hidden w-1/2 bg-ink md:flex md:flex-col md:justify-between md:p-12 lg:p-16">
        <div className="flex h-full flex-col justify-center text-white">
          <div className="max-w-md">
            <h2 className="font-display text-4xl font-medium leading-tight">
              Get back to growing your business.
            </h2>
            <p className="mt-6 text-lg text-white/70">
              Your AI marketing team is waiting for your next instruction. Securely reset your password to regain access.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
