import React from "react";

const TRUST_ITEMS = [
  { mark: "01", title: "Server-held provider keys", detail: "Credentials never ship to the browser" },
  { mark: "02", title: "Review before publishing", detail: "Generated content stays under your control" },
  { mark: "03", title: "Traceable generation", detail: "Provider, model, usage, and job state are recorded" },
];

export function TrustStrip() {
  return (
    <section aria-label="Platform safeguards" className="w-full border-y border-ink/10 bg-surface-raised">
      <div className="mx-auto grid max-w-6xl divide-y divide-ink/10 px-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {TRUST_ITEMS.map((item) => (
          <div key={item.mark} className="flex gap-4 py-5 sm:px-6 first:pl-0 last:pr-0">
            <span aria-hidden="true" className="font-display text-sm font-semibold text-primary-700">{item.mark}</span>
            <div>
              <p className="text-sm font-semibold text-ink">{item.title}</p>
              <p className="mt-1 text-xs leading-5 text-ink-muted">{item.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
