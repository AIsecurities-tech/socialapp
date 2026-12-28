"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Authentication failed.");
      router.push("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-primary-900 px-5 py-12 text-white">
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-accent" />
      <div aria-hidden="true" className="absolute -right-40 -top-40 h-96 w-96 rounded-full border border-white/10" />
      <div className="relative w-full max-w-md">
        <header className="mb-8 border-l-2 border-accent pl-5">
          <p className="text-sm font-medium text-white/65">SocialApp operations</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Administrator access</h1>
          <p className="mt-2 text-sm leading-6 text-white/65">Separate credentials are required for this audited control surface.</p>
        </header>

        <section className="rounded-xl border border-white/15 bg-white/[0.06] p-6 shadow-2xl backdrop-blur sm:p-8" aria-labelledby="login-title">
          <h2 id="login-title" className="text-lg font-semibold">Sign in</h2>
          <form onSubmit={submit} className="mt-6 space-y-5">
            <div><label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-white/80">Admin email</label><input id="admin-email" autoComplete="username" className="w-full rounded-lg border border-white/15 bg-black/20 px-4 py-3 text-white placeholder:text-white/35 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" type="email" placeholder="admin@socialapp.app" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
            <div><label htmlFor="admin-password" className="mb-2 block text-sm font-medium text-white/80">Password</label><input id="admin-password" autoComplete="current-password" className="w-full rounded-lg border border-white/15 bg-black/20 px-4 py-3 text-white placeholder:text-white/35 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" type="password" placeholder="Enter your password" required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
            {error && <div role="alert" aria-live="assertive" className="rounded-lg border border-red-300/25 bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-accent px-4 py-3 font-semibold text-white hover:brightness-110 disabled:cursor-wait disabled:opacity-60">{loading ? "Authenticating…" : "Authorize session"}</button>
          </form>
        </section>

        <p className="mt-6 text-center text-xs leading-5 text-white/55">Successful sign-ins are written to the admin audit trail. MFA is not yet enabled in this deployment.</p>
      </div>
    </main>
  );
}
