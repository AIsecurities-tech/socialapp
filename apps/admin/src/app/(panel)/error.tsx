"use client";

export default function AdminPanelError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="mx-auto max-w-2xl p-4 sm:p-8"><div role="alert" className="rounded-xl border border-error/30 bg-error/10 p-6"><h1 className="font-display text-xl font-semibold text-red-200">Admin page could not be loaded</h1><p className="mt-2 text-sm text-ink-muted">The request failed without applying an operation. Retry or review server logs using the request timestamp.</p><button type="button" onClick={reset} className="mt-5 rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/5">Retry</button></div></div>;
}
