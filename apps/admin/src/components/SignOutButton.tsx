"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setLoading(true); setError(null);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Sign out failed. Try again.");
      router.push("/login"); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Sign out failed."); setLoading(false); }
  }

  return <div><button type="button" onClick={() => void signOut()} disabled={loading} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/70 hover:bg-white/5 hover:text-white disabled:opacity-50">{loading ? "Signing out…" : "Sign out"}</button>{error && <p role="alert" className="mt-2 text-xs text-red-300">{error}</p>}</div>;
}
