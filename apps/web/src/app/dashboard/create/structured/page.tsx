"use client";

import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/dashboard/PageShell";
import { GeneratorPreset, ModuleGenerator } from "@/components/dashboard/ModuleGenerator";
import { GenerationReadiness } from "@/components/dashboard/GenerationReadiness";

/**
 * Addendum Section H — the Structured Content module.
 *
 * Multi-part output: carousels, slide copy, ad packages, campaign sets, and
 * repurposing an existing piece into other formats.
 */
const PRESETS: GeneratorPreset[] = [
  {
    id: "carousel",
    label: "Carousel",
    summary: "A slide-by-slide carousel: hook slide, body slides, and a closing call to action.",
    contentType: "CAROUSEL",
    platform: "INSTAGRAM",
    objective: "A carousel that teaches one useful idea",
    instructions: "Return slides labelled Slide 1..N. Slide 1 is the hook, the last slide is the call to action. Keep each slide under 25 words.",
  },
  {
    id: "slides",
    label: "Multi-slide copy",
    summary: "Longer-form slide copy for a deeper explainer across many slides.",
    contentType: "CAROUSEL",
    platform: "LINKEDIN",
    objective: "A multi-slide explainer on our area of expertise",
    instructions: "Return 8 to 10 labelled slides with a short heading and two lines of body copy each, then a post caption.",
  },
  {
    id: "advertisement",
    label: "Advertisement",
    summary: "A single ad with headline, primary text, description, and call-to-action variants.",
    contentType: "AD",
    platform: "FACEBOOK",
    objective: "A paid ad promoting our main offer",
    instructions: "Return headline, primary text, description, and 3 call-to-action variants as clearly labelled fields.",
  },
  {
    id: "ad-package",
    label: "Ad copy package",
    summary: "Several ad variants built for A/B testing against one another.",
    contentType: "AD",
    platform: "FACEBOOK",
    objective: "A set of ad variants to test against each other",
    instructions: "Return 4 ad variants. Each has headline, primary text, and CTA, and each tests a different angle. Name the angle.",
  },
  {
    id: "campaign",
    label: "Campaign content",
    summary: "A themed sequence of posts that build on each other over a campaign.",
    contentType: "SEASONAL",
    platform: "INSTAGRAM",
    objective: "A short campaign sequence around one theme",
    instructions: "Return a 5-post campaign sequence. For each post: its role in the arc, the copy, and the suggested day.",
  },
  {
    id: "repurpose",
    label: "Repurpose",
    summary: "Take one piece of content and rework it for other platforms and formats.",
    contentType: "PROMOTIONAL",
    platform: "LINKEDIN",
    objective: "Repurpose an existing piece of content for other channels",
    instructions:
      "Paste the source content in the constraints box. Rewrite it for Instagram caption, LinkedIn post, X thread, and a short reel hook, each labelled.",
  },
];

export default function StructuredModulePage() {
  const preset = useSearchParams().get("preset") ?? undefined;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow="Create · Structured"
        title="Structured content"
        description="Multi-part output where the shape matters: carousels, slide decks, ad packages, campaign sequences, and repurposing."
      />
      <GenerationReadiness operation="TEXT_GENERATION" />
      <ModuleGenerator presets={PRESETS} initialPreset={preset} backHref="/dashboard/create" backLabel="Back to all modules" />
    </div>
  );
}
