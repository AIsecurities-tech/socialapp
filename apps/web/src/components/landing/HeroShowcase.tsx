import Image from "next/image";
import { EXAMPLE_IMAGES } from "./example-media";

/**
 * Hero visual: one phone showing finished food posts that crossfade, a quiet
 * wall of posts behind it, and a single captioned Draft -> Approved -> Scheduled
 * sequence beside (or below) the phone, never over the post.
 *
 * Motion is CSS only. Under Pause motion (html[data-motion="paused"]) and
 * prefers-reduced-motion every animation is switched off in globals.css, which
 * leaves the first post and the finished sequence on screen. Nothing starts
 * hidden waiting for script.
 */

/** Six still tiles behind the phone. No drift, so nothing competes with it. */
const WALL = [
  "cafe/latte-art",
  "boutique/festive",
  "salon/styling",
  "fitness/training",
  "real-estate/living",
  "cafe/cold-brew",
];

function bySrc(key: string) {
  return EXAMPLE_IMAGES.find((image) => image.src === `/media/examples/${key}.jpg`);
}

/** Three finished, recognisable food posts for the phone. */
const SLIDES = [
  { key: "restaurant/dessert", handle: "bellavista", title: "Tiramisu, made today", line: "Soft, cold and gone by evening. Save a slice for yourself." },
  { key: "cafe/pastry", handle: "crumb.and.co", title: "Fresh out of the oven", line: "Warm pastries from 8 am. Come early for the best pick." },
  { key: "restaurant/family-deal", handle: "bellavista", title: "Family deal: 20% off", line: "Sunday lunch for the whole table. Book before Friday." },
].map((slide) => ({ ...slide, image: bySrc(slide.key) }));

const STEPS = [
  { label: "Draft", note: "Caption and image are written for you", icon: "M4 20h4l10-10-4-4L4 16v4zM14 6l4 4" },
  { label: "Approved", note: "You review it and say yes", icon: "M5 12l5 5L20 7" },
  { label: "Scheduled", note: "Set to go out when you choose", icon: "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z" },
];

export function HeroShowcase() {
  const wall = WALL.map(bySrc).filter(Boolean);
  const credits = SLIDES.map((slide) => slide.image).filter(Boolean);

  return (
    <div data-testid="hero-showcase" className="relative mx-auto w-full max-w-[580px]">
      {/* Post wall: a quiet backdrop, hidden from assistive tech. */}
      <div
        aria-hidden="true"
        data-testid="hero-wall"
        className="pointer-events-none absolute -inset-x-6 -inset-y-6 grid grid-cols-3 content-center gap-3 overflow-hidden opacity-[0.1] grayscale-[60%] [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_70%)]"
        style={{ transform: "rotate(-8deg)" }}
      >
        {wall.map((image) => (
          <div key={image!.src} className="relative aspect-[4/5] overflow-hidden rounded-xl">
            <Image src={image!.src} alt="" fill sizes="150px" className="object-cover" />
          </div>
        ))}
      </div>

      {/* Warm glow so the phone stands off the indigo band. */}
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: "radial-gradient(closest-side, hsl(var(--accent-500) / 0.35), transparent)" }}
      />

      <div className="relative z-10 flex flex-col items-center justify-center gap-6 py-2 sm:flex-row sm:gap-5">
        <div className="hero-in hero-float" style={{ "--d": "380ms" } as React.CSSProperties}>
          <div className="h-[432px] w-[216px] shrink-0 rounded-[2.1rem] bg-[#07081a] p-2.5 shadow-lg ring-1 ring-inset ring-white/20 sm:h-[480px] sm:w-[240px] lg:h-[448px] lg:w-[224px] xl:h-[500px] xl:w-[250px]">
            <div data-testid="hero-phone" className="relative h-full w-full overflow-hidden rounded-[1.7rem] bg-black">
              {SLIDES.map((slide, index) =>
                slide.image ? (
                  <div
                    key={slide.key}
                    className="hero-slide absolute inset-0"
                    data-first={index === 0 ? "" : undefined}
                    style={{ "--d": `${index * 5}s` } as React.CSSProperties}
                  >
                    <Image
                      src={slide.image.src}
                      alt={index === 0 ? slide.image.alt : ""}
                      aria-hidden={index === 0 ? undefined : true}
                      fill
                      sizes="250px"
                      priority={index === 0}
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent via-35% to-black/80" />
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                      <strong className="mb-1 block font-display text-[19px] leading-tight">{slide.title}</strong>
                      <span className="block text-[12.5px] leading-snug text-white/90">{slide.line}</span>
                    </div>
                    <div className="absolute inset-x-0 top-[34px] flex items-center gap-2 px-3.5 text-[12px] font-semibold text-white">
                      <span aria-hidden="true" className="h-6 w-6 shrink-0 rounded-full border-2 border-white bg-gradient-to-br from-accent-400 to-error-600" />
                      <span className="truncate">{slide.handle}</span>
                      <span className="ml-auto shrink-0 rounded bg-black/60 px-1.5 py-1 text-[9px] uppercase tracking-wider backdrop-blur-sm">Example</span>
                    </div>
                  </div>
                ) : null
              )}
              {/* Story bars: each lights while its own post is showing. */}
              <div aria-hidden="true" className="absolute inset-x-3.5 top-3.5 z-10 grid grid-cols-3 gap-1">
                {SLIDES.map((slide, index) => (
                  <span key={slide.key} className="relative h-[3px] overflow-hidden rounded bg-white/30">
                    <span
                      className="hero-slide absolute inset-0 rounded bg-white"
                      data-first={index === 0 ? "" : undefined}
                      style={{ "--d": `${index * 5}s` } as React.CSSProperties}
                    />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Draft -> Approved -> Scheduled, beside the phone from sm up and
            below it on narrow screens, so it never covers the post. */}
        <div
          data-testid="hero-sequence"
          className="hero-in w-full max-w-[22rem] rounded-2xl border border-white/15 bg-white/[0.07] p-3.5 backdrop-blur-sm sm:w-[11.5rem] sm:max-w-none sm:p-4"
          style={{ "--d": "620ms" } as React.CSSProperties}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Example: one post, start to finish</p>
          <ol className="mt-3 grid grid-cols-3 gap-2 sm:flex sm:flex-col sm:gap-3.5">
            {STEPS.map((step, index) => (
              <li key={step.label} className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:items-start sm:gap-3 sm:text-left">
                <span
                  aria-hidden="true"
                  className="hero-step grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-white"
                  style={{ "--d": `${index * 3}s` } as React.CSSProperties}
                >
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={step.icon} />
                  </svg>
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-white">{step.label}</span>
                  <span className="mt-0.5 hidden text-[12px] leading-snug text-white/65 sm:block">{step.note}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <p className="relative z-10 mt-4 text-center text-[11px] leading-relaxed text-white/55">
        Example posts. Photos by{" "}
        {credits.map((image, index) => (
          <span key={image!.slug}>
            {index > 0 && (index === credits.length - 1 ? " and " : ", ")}
            <a href={image!.sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-white/30 underline-offset-2 hover:text-white">
              {image!.photographer}
            </a>
          </span>
        ))}{" "}
        on Pexels.
      </p>
    </div>
  );
}
