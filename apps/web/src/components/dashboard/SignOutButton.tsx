"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Signs out via the JSON API and then navigates.
 *
 * A plain form POST to `/api/auth/logout` would clear the cookie but leave the
 * browser sitting on a raw JSON response, so the click is handled here instead.
 */
export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      disabled={busy}
      className={
        className ??
        "rounded-lg border border-ink/15 bg-surface-raised px-4 py-2 text-sm font-medium text-ink hover:bg-ink/5 disabled:opacity-55"
      }
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
