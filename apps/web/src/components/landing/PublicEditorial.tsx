import React from "react";
import { TestimonialCarousel, type TestimonialRecord } from "./Sections";

const festivalDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

export function FestivalSection({ festivals }: { festivals: { id: string; name: string; date: Date }[] }) {
  return <section id="festivals" className="mx-auto max-w-6xl px-6 py-16">
    <h2 className="font-display text-3xl font-semibold text-primary-900">Festivals coming up</h2>
    {festivals.length ? <ul className="my-6 grid gap-4 sm:grid-cols-2">
      {festivals.map(f => <li key={f.id} className="border-l-2 border-accent pl-4"><strong>{f.name}</strong><br />
        <time dateTime={f.date.toISOString()}>{festivalDate.format(f.date)}</time>
      </li>)}
    </ul> : <p className="my-5 text-ink-muted">No upcoming festival dates are listed.</p>}
    <h3 className="mt-6 font-semibold">Post ideas for festivals</h3><p className="mt-1 text-sm text-ink-muted">Sample posts to show the style. Edit them to fit your business.</p>
    <ul className="mt-3 grid gap-4 sm:grid-cols-2">
      {[['Diwali greeting', 'From our kitchen to your table, wishing you a bright Diwali.'], ['Uttarayan invitation', 'Flying kites today? Stop by for chai after the last kite lands.']].map(([title, copy]) => <li key={title} className="lift rounded-xl border border-ink/15 bg-surface-raised p-5"><span className="text-sm font-semibold text-primary-700">Example</span><h4 className="font-semibold">{title}</h4><p>{copy}</p></li>)}
    </ul>
  </section>;
}

export function PublishedTestimonials({ testimonials }: { testimonials: TestimonialRecord[] }) {
  if (!testimonials.length) return null;
  return <section id="testimonials" className="border-y border-ink/10 bg-surface-raised">
    <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24"><h2 className="font-display text-3xl font-semibold text-primary-900">What customers say</h2>
      <TestimonialCarousel testimonials={testimonials} />
    </div>
  </section>;
}
