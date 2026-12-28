import Image from "next/image";
import { EXAMPLE_IMAGES } from "../landing/example-media";

/**
 * The background scene shared by every auth page.
 *
 * This was an inline SVG of faceless figures and wireframe panels. It was cheap
 * and themeable, but it advertised nothing: a product that sells good-looking
 * social posts should show posts on the page where people decide to sign in.
 *
 * Now it is a drifting collage of the same real photography the landing page
 * gallery uses, washed into the brand gradient and masked so it fades out well
 * before the form card, which must stay high contrast.
 *
 * Purely decorative: hidden from assistive technology, and every image has an
 * empty alt. The copy in the card carries all the meaning.
 */

const COLLAGE = [
  "restaurant/wood-fired",
  "cafe/latte-art",
  "boutique/festive",
  "salon/styling",
  "fitness/training",
  "real-estate/living",
  "restaurant/dessert",
  "cafe/pastry",
  "salon/colour",
  "boutique/accessory",
  "fitness/class",
  "real-estate/balcony",
];

function pick(key: string) {
  return EXAMPLE_IMAGES.find((image) => image.src === `/media/examples/${key}.jpg`);
}

export function AuthBackdrop() {
  const tiles = COLLAGE.map(pick).filter(Boolean);
  const columns = [tiles.slice(0, 4), tiles.slice(4, 8), tiles.slice(8, 12)];

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Brand wash sits under the photography. */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-900 via-primary-900 to-primary-700" />

      {/* Photo collage, weighted left so the card side stays clean. The mask
          fades it out horizontally and vertically rather than cutting a hard
          edge across the scene. */}
      <div
        className="absolute inset-y-[-12%] left-[-6%] w-[78%] opacity-[0.30] lg:w-[62%]"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, #000 14%, #000 58%, transparent 96%), linear-gradient(to bottom, transparent 0%, #000 12%, #000 80%, transparent 100%)",
          maskComposite: "intersect",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, #000 14%, #000 58%, transparent 96%), linear-gradient(to bottom, transparent 0%, #000 12%, #000 80%, transparent 100%)",
          WebkitMaskComposite: "source-in",
        }}
      >
        <div className="grid grid-cols-3 gap-4" style={{ transform: "rotate(-8deg) scale(1.2)" }}>
          {columns.map((column, index) => (
            <div
              key={index}
              className="grid gap-4 motion-safe:animate-[socialapp-wall_46s_linear_infinite]"
              style={{
                animationDuration: `${44 + index * 9}s`,
                animationDirection: index === 1 ? "reverse" : "normal",
              }}
            >
              {[...column, ...column].map((image, tile) => (
                <div key={`${image!.slug}-${tile}`} className="relative aspect-[4/5] overflow-hidden rounded-2xl">
                  <Image src={image!.src} alt="" fill sizes="220px" className="object-cover" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Colour orbs on top of the photography, which keeps the scene reading as
          brand-first rather than as a stock photo wall. */}
      <div className="absolute -left-32 top-0 h-[28rem] w-[28rem] rounded-full bg-primary-500/25 blur-3xl" />
      <div className="absolute -right-20 bottom-0 h-[26rem] w-[26rem] rounded-full bg-accent/20 blur-3xl" />

      {/* Deepens the right edge so the white card always has contrast behind it. */}
      <div className="absolute inset-0 bg-gradient-to-l from-primary-950/85 via-primary-950/35 to-transparent" />
    </div>
  );
}