import type { Metadata } from "next";
import Link from "next/link";
import { TrustStrip } from "@socialapp/design-system";
import { prisma } from "@socialapp/db";
import { ContactRequestForm } from "@/components/landing/ContactForms";
import { ExampleGallery } from "@/components/landing/ExampleGallery";
import { FeatureShowcase } from "@/components/landing/FeatureShowcase";
import { AnimatedStats, CapabilityMarquee } from "@/components/landing/LandingExtras";
import { HeroShowcase } from "@/components/landing/HeroShowcase";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { Reveal } from "@/components/landing/Reveal";
import { DynamicOverview } from "@/components/landing/DynamicOverview";
import { IntegrationsShowcase, PricingPlans } from "@/components/landing/Sections";
import { FestivalSection, PublishedTestimonials } from "@/components/landing/PublicEditorial";
import { formatPlanAmount, formatPublicPlan, publicPlanFields } from "@/lib/public-plans";
import { AudienceSelector, WorkflowRail, AboutStats, AboutValues } from "@/components/landing/AboutUs";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { WatchItWork } from "@/components/landing/WatchItWork";
import { isFeatureEnabled } from "@/lib/feature-flags";

/**
 * The marketing page is cached and refreshed at most once a minute instead of
 * being rendered from scratch on every request. It reads a few database rows
 * (plans, festivals, testimonials, a feature flag, a system setting) which do
 * not need to be second-fresh; an admin change appears within a minute.
 */
export const revalidate = 60;

const PAGE_TITLE = "A month of posts for your business, ready before your chai.";
const PAGE_DESCRIPTION =
  "Turn an offer or event into captions and images in your brand's voice. Review the post, then choose when to schedule it.";

/** Home page metadata follows the hero message; the layout keeps the site name. */
export async function generateMetadata(): Promise<Metadata> {
  let siteName = "SocialApp";
  try {
    siteName = (await prisma.themeSetting.findUnique({ where: { id: "active" }, select: { siteName: true } }))?.siteName || siteName;
  } catch {
    // Fall back to the default name when the database is unavailable.
  }
  const title = `${PAGE_TITLE} | ${siteName}`;
  return {
    title,
    description: PAGE_DESCRIPTION,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      url: "/",
      title,
      description: PAGE_DESCRIPTION,
      siteName,
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: PAGE_DESCRIPTION,
      images: ["/twitter-image.png"],
    },
  };
}

// ---------------------------------------------------------------- content ----

/** Secondary capabilities, listed under the interactive feature showcase. */
const SUPPORTING_FEATURES = [
  { icon: "S", name: "Structured content", desc: "Carousels, multi-slide decks, ad copy packages, and campaign sequences built as one flow." },
  { icon: "R", name: "Reels and video assets", desc: "Concepts, scripts, hooks, shot lists, voiceover, and subtitles: the writing you film from." },
  { icon: "L", name: "Content library", desc: "Filter everything you have made by state, platform, and type, and act on it in bulk." },
  { icon: "C", name: "Credits and usage ledger", desc: "Each generation writes a usage row and a ledger entry in one transaction, so the balance reconciles." },
  { icon: "A", name: "Client-visible audit trail", desc: "Who generated, edited, approved, and scheduled each piece, not just an admin-only log." },
  { icon: "T", name: "Team roles", desc: "Owner, admin, editor, and viewer scopes, with every API call checked against your membership." },
];

const AI_CAPABILITIES = [
  {
    group: "Copy & Content",
    blurb: "One module for everything written: the caption, the hashtags, and the call to action arrive together.",
    items: ["Professional captions", "Promotional copy", "Educational copy", "Product & service copy", "Announcements", "Festival & seasonal", "Local events", "Questions & polls", "Story ideas", "Hashtags & CTAs"],
  },
  {
    group: "Visual Content",
    blurb: "Image generation with brand context applied and the aspect ratio your placement needs.",
    items: ["AI image generation", "Promotional posters", "Festival creatives", "Branded images", "Social graphics", "Ad creatives", "Templates", "Image variations"],
  },
  {
    group: "Video",
    blurb: "The writing a shoot needs: what to say, in what order, and what appears on screen.",
    items: ["Reel concepts", "Reel scripts", "Hooks", "Scene breakdown", "Voiceover", "Captions & subtitles", "Reel cover"],
  },
  {
    group: "Structured Content",
    blurb: "Multi-part output where the shape matters as much as the words.",
    items: ["Carousels", "Multi-slide copy", "Ad copy packages", "Campaign content"],
  },
];

const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "Product", href: "#watch" },
  { label: "Features", href: "#features" },
  { label: "Examples", href: "#examples" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
  { label: "Book a demo", href: "#book-demo" },
  { label: "Sign in", href: "/login" },
  { label: "Create account", href: "/signup" },
];

async function getPublishedTestimonials() {
  try {
    // The admin flag can hide the section entirely, independently of whether
    // any individual quote is published.
    const sectionEnabled = await isFeatureEnabled("platform.landing_testimonials", { fallback: false });
    if (!sectionEnabled) return [];

    return await prisma.testimonial.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 6,
      select: { id: true, authorName: true, authorRole: true, company: true, quote: true },
    });
  } catch {
    return [];
  }
}

/** Returns the operator's maintenance message only while the flag is on. */
async function getMaintenanceNotice() {
  try {
    const enabled = await isFeatureEnabled("platform.maintenance_banner", { fallback: false });
    if (!enabled) return null;
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "platform.maintenance_message" },
      select: { value: true },
    });
    return setting?.value?.trim() || null;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ page ----

export default async function LandingPage() {
  // Include all of today's events, including those stored at midnight.
  const indiaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [plans, festivals, testimonials, maintenanceNotice, theme] = await Promise.all([
    prisma.plan.findMany({ where: { isActive: true, priceMonthlyCents: { gt: 0 }, name: { not: "FREE" } }, select: publicPlanFields, orderBy: [{ priceMonthlyCents: "asc" }, { name: "asc" }] }),
    prisma.festival.findMany({ where: { date: { gte: new Date(`${indiaDay}T00:00:00+05:30`) } }, select: { id: true, name: true, date: true }, orderBy: [{ date: "asc" }, { id: "asc" }], take: 4 }),
    getPublishedTestimonials(),
    getMaintenanceNotice(),
    prisma.themeSetting.findUnique({ where: { id: "active" } }).then(t => t || { siteName: "SocialApp", tagline: "Brand-aware content operations" })
  ]);
  const origin = process.env.WEB_APP_ORIGIN || "https://socialapp.test";

  // The cheapest active paid plan, as the page already loads it. Plans are
  // sorted by price, so the first row is the lowest.
  const fromInr = plans.length ? formatPlanAmount("INR", plans[0].priceMonthlyCents) : "₹1,999";
  const usdCents = plans.map((plan) => plan.priceMonthlyUsdCents).filter((cents): cents is number => cents != null && cents > 0);
  const fromUsd = usdCents.length ? formatPlanAmount("USD", Math.min(...usdCents)) : "$29";

  const planNames = plans.length
    ? new Intl.ListFormat("en", { type: "conjunction" }).format(plans.map((plan) => formatPublicPlan(plan).name))
    : "Starter, Pro and Premium";

  const faqs = [
    { question: "How does pricing work?", answer: `Every plan is paid monthly: ${planNames}, from ${fromInr} or ${fromUsd} a month. Choose a plan in the pricing section and our team activates it for your workspace. There is no trial period.` },
    { question: "Will anything post without my approval?", answer: "No. SocialApp drafts the caption and image, then the post waits for you. You review it, approve it, and choose when to schedule it." },
    { question: "Does SocialApp publish for me?", answer: "Direct publishing to a platform switches on only after that account is connected and verified. Until then you schedule the post on your calendar, and nothing goes out without your approval." },
    { question: "Can I use it for Indian festivals and local offers?", answer: "Yes. The calendar lists upcoming festivals, and you can turn an offer or event into captions and images in your brand's voice." },
    { question: "How are credits counted?", answer: "Each generation writes a usage row and a credit ledger entry inside one transaction, so the balance in your dashboard always reconciles." },
    { question: "Can my team use one workspace?", answer: "Yes. Owner, admin, editor, and viewer roles control who can create, approve, and schedule, and the audit trail shows who did what." },
    { question: "Where are provider credentials stored?", answer: "Provider keys are read from server configuration. They are never accepted from, or returned to, the browser." },
    { question: "What happens if image or caption generation is unavailable?", answer: "You see a clear message. SocialApp does not substitute placeholder output or record usage for work that did not happen." },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": theme.siteName,
    "description": theme.tagline,
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Web",
    "url": origin,
    "offers": plans.length ? {
      "@type": "AggregateOffer", "priceCurrency": "INR", "offerCount": plans.length,
      "lowPrice": plans[0].priceMonthlyCents / 100,
      "highPrice": plans[plans.length - 1].priceMonthlyCents / 100,
    } : undefined
  };

  return (
    <div className="min-h-screen bg-surface text-ink selection:bg-primary-100">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a href="#main-content" className="sr-only z-[100] rounded-md bg-white px-4 py-2 text-primary-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>

      {maintenanceNotice && (
        <div role="status" className="border-b border-warning/30 bg-warning/10 px-5 py-3 text-center text-sm text-ink sm:px-6">
          {maintenanceNotice}
        </div>
      )}

      <LandingHeader siteName={theme.siteName} />

      <main id="main-content">
        {/* Hero */}
        <section id="top" className="relative overflow-hidden border-b-4 border-accent bg-primary-950 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(1200px 600px at 75% 20%, hsl(var(--primary-700) / 0.55) 0%, transparent 60%), radial-gradient(800px 500px at 10% 90%, hsl(var(--primary-800) / 0.45) 0%, transparent 60%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.07] [mask-image:radial-gradient(ellipse_at_60%_40%,#000_30%,transparent_75%)]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-0 px-5 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16">
            <div className="max-lg:contents">
              <p className="hero-in inline-flex w-fit justify-self-start rounded-full border border-white/20 px-3 py-1 text-sm text-white/80" style={{ "--d": "0ms" } as React.CSSProperties}>
                {festivals[0] ? `Next festival: ${festivals[0].name}` : "Plan your festival posts"}
              </p>
              <h1
                className="hero-in mt-4 font-display text-[2.15rem] font-semibold leading-[1.1] tracking-tight sm:text-5xl xl:text-[3.4rem]"
                style={{ "--d": "90ms" } as React.CSSProperties}
              >
                A month of posts for your business,{" "}
                <span className="bg-gradient-to-r from-accent-300 to-accent-500 bg-clip-text text-transparent">ready before your chai.</span>
              </h1>
              <p className="hero-in mt-4 max-w-xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8" style={{ "--d": "190ms" } as React.CSSProperties}>
                Turn an offer or event into captions and images in your brand&apos;s voice. Review the post, then choose when to schedule it.
              </p>
              <div className="hero-in mt-6 flex flex-col gap-3 sm:flex-row" style={{ "--d": "290ms" } as React.CSSProperties}>
                <a href="#pricing" className="flex min-h-12 items-center justify-center rounded-lg bg-accent-400 px-6 py-3 text-center font-semibold text-primary-950 shadow-lg transition-[filter,transform] hover:-translate-y-0.5 hover:brightness-105">
                  See plans and pricing
                </a>
                <a href="#watch" className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-white/30 px-6 py-3 text-center font-semibold text-white transition-colors hover:bg-white/10">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                  Watch it work
                </a>
              </div>
              <ul className="hero-in mt-6 grid gap-2 max-lg:order-3 max-lg:mt-2 text-sm text-white/75" style={{ "--d": "380ms" } as React.CSSProperties}>
                {[
                  `Plans from ${fromInr} a month`,
                  "Nothing posts without your approval",
                  "Built for Indian festivals and local businesses",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent-400/20 text-xs text-accent-300">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="max-lg:order-2 max-lg:mt-8">
              <HeroShowcase />
            </div>
          </div>
        </section>

        {/* Platform and capability strip */}
        <CapabilityMarquee />

        {/* Watch it work */}
        <section id="watch" className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
          <WatchItWork />
        </section>

        {/* Product overview */}
        <section id="overview" className="mx-auto max-w-6xl px-5 pb-16 sm:px-6 sm:pb-24">
          <DynamicOverview />

          <Reveal className="mt-14" delay={80}>
            <AnimatedStats />
          </Reveal>
        </section>

        {/* Features */}
        <section id="features" className="border-y border-ink/10 bg-surface-raised">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <Reveal className="max-w-2xl">
              <p className="text-sm font-semibold text-primary-700">Features</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-primary-900 sm:text-4xl">Every surface, shown in context</h2>
              <p className="mt-4 text-lg leading-7 text-ink-muted">
                Pick a feature to see what the screen looks like and exactly what it does. Anything that needs a provider key or a
                connected account says so.
              </p>
            </Reveal>

            <FeatureShowcase />

            <Reveal className="mt-12" delay={60}>
              <h3 className="font-display text-xl font-semibold text-primary-900">Also included</h3>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {SUPPORTING_FEATURES.map((feature) => (
                  <article key={feature.name} className="lift rounded-xl border border-ink/15 bg-surface p-5">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-100 font-display text-sm font-bold text-primary-900"
                    >
                      {feature.icon}
                    </span>
                    <h4 className="mt-3.5 font-semibold text-ink">{feature.name}</h4>
                    <p className="mt-1.5 text-sm leading-6 text-ink-muted">{feature.desc}</p>
                  </article>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Example output: real photography, so the page shows what the product makes. */}
        <section id="examples" className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold text-primary-700">Examples</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-primary-900 sm:text-4xl">
              See the posts it makes for a business like yours
            </h2>
            <p className="mt-4 text-lg leading-7 text-ink-muted">
              Pick a business type. Each tile is one of the formats SocialApp produces: feed posts, story frames,
              carousels and offer cards.
            </p>
          </Reveal>
          <Reveal delay={60}>
            <ExampleGallery />
          </Reveal>
        </section>

        {/* AI capabilities */}
        <section id="ai-capabilities" className="border-y border-ink/10 bg-primary-50">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-primary-700">AI capabilities</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-primary-900 sm:text-4xl">Four modules, many presets</h2>
              <p className="mt-4 text-lg leading-7 text-ink-muted">Capabilities are grouped so you pick a module and then a preset, instead of hunting through a dozen near-identical screens.</p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {AI_CAPABILITIES.map((capability, index) => (
                <Reveal key={capability.group} as="article" delay={index * 70} className="lift rounded-xl border border-primary-700/15 bg-surface-raised p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-xl font-semibold text-primary-900">{capability.group}</h3>
                    <span className="shrink-0 rounded-full bg-primary-900 px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
                      {capability.items.length}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-ink-muted">{capability.blurb}</p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {capability.items.map((item) => (
                      <li key={item} className="rounded-full border border-ink/15 bg-surface px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-primary-500 hover:text-ink">{item}</li>
                    ))}
                  </ul>
                </Reveal>
              ))}
            </div>
            <p className="mt-6 text-sm text-ink-muted">Video and image presets need a configured image or video provider. Without one, the app tells you so instead of showing sample media.</p>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-b border-ink/10 bg-primary-50/40">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <Reveal className="max-w-2xl">
              <p className="text-sm font-semibold text-primary-700">How It Works</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-primary-900 sm:text-4xl">
                From your brief to your calendar
              </h2>
              <p className="mt-4 text-lg leading-7 text-ink-muted">
                Five steps, each with one job. Walk through them below. SocialApp never jumps from a button click to a made-up
                success screen.
              </p>
            </Reveal>
            <HowItWorks />
          </div>
        </section>

        {/* Content workflow */}
        <section id="content-workflow" className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold text-primary-700">Content workflow</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-primary-900 sm:text-4xl">
              Every post has a visible status
            </h2>
            <p className="mt-4 text-lg leading-7 text-ink-muted">
              Status changes are checked on the server, so a post cannot jump ahead of your approval.
            </p>
          </Reveal>
          <WorkflowRail />
        </section>

        <FestivalSection festivals={festivals} />

        {/* Who it's for */}
        <section id="who" className="border-y border-ink/10 bg-surface-raised">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <Reveal className="max-w-2xl">
              <p className="text-sm font-semibold text-primary-700">Who it&apos;s for</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-primary-900 sm:text-4xl">
                Built for the person who also runs the business
              </h2>
            </Reveal>
            <AudienceSelector />
          </div>
        </section>

        <PublishedTestimonials testimonials={testimonials} />

        {/* Trust and control */}
        <section id="integrations" className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold text-primary-700">Trust and control</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-primary-900 sm:text-4xl">
              Seven platforms, honest status
            </h2>
            <p className="mt-4 text-lg leading-7 text-ink-muted">
              Switch between what SocialApp can generate today and what direct publishing still requires. Every card states its real
              position.
            </p>
          </Reveal>
          <IntegrationsShowcase />
          <div className="mt-12">
            <TrustStrip />
          </div>
          <div id="integrity" className="mt-12 grid gap-6 lg:grid-cols-3">
            {[
              { title: "Your workspace stays yours", copy: "Workspace, brand, and plan come from your signed-in membership, never from values a browser sends." },
              { title: "No made-up output", copy: "If a caption or image service is unavailable, you see a clear message instead of placeholder content." },
              { title: "Honest publishing", copy: "A platform shows as live only once a real connection is made and verified. Anything else says it is not available yet." },
            ].map((item, index) => (
              <Reveal key={item.title} as="article" delay={index * 80} className="lift rounded-xl border border-primary-700/15 bg-surface-raised p-6">
                <h3 className="font-display text-xl font-semibold text-primary-900">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-ink-muted">{item.copy}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-y border-ink/10 bg-surface-raised">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <Reveal className="max-w-2xl">
              <p className="text-sm font-semibold text-primary-700">Pricing</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-primary-900 sm:text-4xl">
                Pick the plan that fits your month
              </h2>
              <p className="mt-4 text-lg leading-7 text-ink-muted">
                Every plan is paid monthly. Browse the cards or compare every limit side by side.
              </p>
            </Reveal>
            <PricingPlans plans={plans.map(formatPublicPlan)} />
          </div>
        </section>

        {/* FAQ */}
        <section id="faq">
          <div className="mx-auto max-w-4xl px-5 py-16 sm:px-6 sm:py-24">
            <p className="text-sm font-semibold text-primary-700">FAQ</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-primary-900">Questions before you choose a plan</h2>
            <div className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
              {faqs.map((faq) => (
                <details key={faq.question} className="group py-5">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink transition-colors hover:text-primary-700">
                    <span>{faq.question}</span>
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-ink/15 text-primary-700 transition-transform duration-300 group-open:rotate-45 group-open:border-primary-700"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-3xl text-sm leading-6 text-ink-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="relative overflow-hidden border-y border-ink/10 bg-primary-900 text-white">
          <div className="relative mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-28">
            <Reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary-500/30 bg-primary-500/10 px-5 py-2 text-xs font-bold uppercase tracking-[0.2em] text-primary-300">
                Our Mission
              </span>
              <h2 className="mt-8 font-display text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-6xl">
                Giving small businesses a voice in a noisy world.
              </h2>
              <p className="mt-8 text-xl leading-relaxed text-white/70">
                SocialApp was born from a simple observation: the best brands on social media aren&apos;t the ones with the biggest budgets, but the ones with the most authentic voices. We built a platform to amplify yours.
              </p>
            </Reveal>

            <Reveal delay={100} className="mt-16">
              <AboutStats />
            </Reveal>

            <Reveal delay={200} className="mt-20 border-t border-white/10 pt-16">
              <div className="mb-12 text-center">
                <h3 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">Our Core Values</h3>
                <p className="mt-4 text-lg text-white/60">The principles that guide every feature we ship.</p>
              </div>
              <AboutValues />
            </Reveal>
          </div>
        </section>

        {/* Contact + Book a demo */}
        <section className="border-b border-ink/10 bg-primary-50">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-2">
            <div id="contact" className="rounded-xl border border-ink/15 bg-surface-raised p-6 sm:p-8">
              <p className="text-sm font-semibold text-primary-700">Contact Us</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-primary-900">Ask us anything</h2>
              <p className="mt-2 text-sm leading-6 text-ink-muted">Questions about capabilities, setup, or whether SocialApp fits the way you work.</p>
              <div className="mt-6">
                <ContactRequestForm
                  type="CONTACT"
                  submitLabel="Send message"
                  messageLabel="How can we help?"
                  messagePlaceholder="Tell us about your business and what you publish today."
                  messageRequired
                />
              </div>
            </div>

            <div id="book-demo" className="rounded-xl border border-accent/30 bg-surface-raised p-6 sm:p-8">
              {/* Older links used /#demo; keep them landing on this card. */}
              <span id="demo" aria-hidden="true" />
              <p className="text-sm font-semibold text-accent-700">Book a demo</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-primary-900">See it with your brand</h2>
              <p className="mt-2 text-sm leading-6 text-ink-muted">Share your site and we will walk through how Brand Brain and the review flow would work for you.</p>
              <div className="mt-6">
                <ContactRequestForm
                  type="DEMO"
                  submitLabel="Request demo"
                  showWebsite
                  messageLabel="Anything specific to cover?"
                  messagePlaceholder="Platforms you use, publishing cadence, team size."
                />
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="bg-accent text-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-14 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="font-display text-3xl font-semibold">Plan next month&apos;s posts this afternoon.</h2>
              <p className="mt-2 text-white/85">Pick a plan, set up your brand, and review every post before it goes out.</p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <a href="#pricing" className="flex min-h-12 items-center justify-center rounded-lg bg-white px-6 py-3 font-semibold text-primary-900 hover:bg-primary-50">See plans</a>
              <a href="#book-demo" className="flex min-h-12 items-center justify-center rounded-lg border border-white/60 px-6 py-3 font-semibold text-white hover:bg-white/10">Book a demo</a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-primary-900 px-5 py-12 text-white sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-display text-xl font-semibold">{theme.siteName}</p>
            <p className="mt-2 max-w-xs text-sm leading-6 text-white/65">{theme.tagline}</p>
          </div>

          <nav aria-label="Quick links">
            <p className="text-sm font-semibold">Quick Links</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-white/70">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  {link.href.startsWith("/")
                    ? <Link href={link.href} className="hover:text-white">{link.label}</Link>
                    : <a href={link.href} className="hover:text-white">{link.label}</a>}
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="text-sm font-semibold">Product</p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-white/70">
              <li><a href="#overview" className="hover:text-white">Product overview</a></li>
              <li><a href="#ai-capabilities" className="hover:text-white">AI capabilities</a></li>
              <li><a href="#content-workflow" className="hover:text-white">Content workflow</a></li>
              <li><a href="#integrations" className="hover:text-white">Integrations</a></li>
              {testimonials.length > 0 && <li><a href="#testimonials" className="hover:text-white">Social proof</a></li>}
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold">Company</p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-white/70">
              <li><a href="#about" className="hover:text-white">About Us</a></li>
              <li><a href="#contact" className="hover:text-white">Contact Us</a></li>
              <li><a href="#book-demo" className="hover:text-white">Book a demo</a></li>
              <li><Link href="/login" className="hover:text-white">Sign in</Link></li>
              <li><Link href="/signup" className="hover:text-white">Create account</Link></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-6xl border-t border-white/10 pt-6 text-xs text-white/55">
          © {new Date().getFullYear()} {theme.siteName}. Product capabilities depend on configured services.
        </div>
      </footer>
    </div>
  );
}
