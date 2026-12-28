"use client";

import { useState } from "react";
import Image from "next/image";
import { EXAMPLE_IMAGES, EXAMPLE_INDUSTRIES, type ExampleImage } from "./example-media";

/**
 * "See what it makes for a business like yours."
 *
 * Real photography, not glyphs. A product that sells good-looking social posts
 * cannot illustrate itself with a vector pizza on an orange gradient.
 *
 * Three things keep this honest and fast:
 *
 *  - Every tile carries an "Example" badge. These are sample posts built on
 *    stock photography, not customer work, and the caption under the grid says
 *    so plainly.
 *  - Only the selected industry is mounted, and tiles below the first row load
 *    lazily, so switching tabs does not fetch 24 images.
 *  - The grid reserves space via a fixed aspect ratio, so there is no layout
 *    shift as photos arrive.
 */
export function ExampleGallery() {
  const [industry, setIndustry] = useState(EXAMPLE_INDUSTRIES[0] ?? "Restaurant");
  const tiles = EXAMPLE_IMAGES.filter((image) => image.industry === industry);
  const credits = [...new Set(tiles.map((tile) => tile.photographer))];

  return (
    <div className="mt-8">
      <div role="tablist" aria-label="Business type" className="flex flex-wrap gap-2">
        {EXAMPLE_INDUSTRIES.map((name) => {
          const active = name === industry;
          return (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setIndustry(name)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-fast ${
                active
                  ? "border-primary-700 bg-primary-700 text-[hsl(var(--primary-fg))]"
                  : "border-border bg-surface-raised text-ink-muted hover:border-border-strong hover:text-ink"
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {tiles.map((tile, index) => (
          <GalleryTile key={`${industry}-${tile.slug}`} tile={tile} priority={index === 0} />
        ))}
      </div>

      <p className="mt-5 text-sm leading-6 text-ink-muted">
        These are example posts for a made-up business, shaped like the posts SocialApp makes. Yours use your own logo, colours, products and photos.
        {credits.length > 0 && (
          <>
            {" "}
            Photography by {credits.join(", ")} on{" "}
            <a href="https://www.pexels.com" className="underline hover:text-ink" rel="noopener noreferrer" target="_blank">
              Pexels
            </a>
            .
          </>
        )}
      </p>
    </div>
  );
}

function GalleryTile({ tile, priority }: { tile: ExampleImage; priority: boolean }) {
  return (
    <figure className="group relative transition-shadow duration-200 hover:shadow-md overflow-hidden rounded-xl border border-border bg-surface-sunken shadow-xs">
      {/* 4:5 is the aspect ratio a feed post uses, and reserving it here keeps
          CLS at zero while the photo loads. */}
      <div className="relative aspect-[4/5]">
        <Image
          src={tile.src}
          alt={tile.alt}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-slow ease-out-soft group-hover:scale-[1.03]"
          priority={priority}
          loading={priority ? undefined : "lazy"}
        />
        <span className="absolute left-2.5 top-2.5 rounded bg-black/55 px-1.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
          Example
        </span>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-3">
          <figcaption className="font-display text-sm font-semibold leading-tight text-white">{tile.title}</figcaption>
          <span className="mt-0.5 block text-[11px] text-white/80">{tile.format}</span>
        </div>
      </div>
    </figure>
  );
}