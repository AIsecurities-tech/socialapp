"use client";

import { useEffect, useState } from "react";

const CONTENT_PAIRS = [
  {
    h1: "Create social content with a visible chain of custody.",
    p: "Captions, images, reels, carousels, and a calendar that keeps them in order. SocialApp turns a clear brief and your saved brand context into traceable provider jobs — so you see real output, real failures, and an approval-first record.",
  },
  {
    h1: "Turn your brand's unique voice into scalable marketing.",
    p: "Stop rewriting the same briefs. Feed our AI your style guidelines once, and generate thousands of posts, captions, and visual assets that always sound exactly like you.",
  },
  {
    h1: "Automate your social calendar without losing control.",
    p: "Draft a month of content in minutes, but never publish by accident. Every piece of AI-generated media requires human approval before it hits your social feeds.",
  },
  {
    h1: "Scale your creative output with cost-protected AI.",
    p: "Generate high-quality carousels, hooks, and reels while knowing exactly what you'll spend. Our transparent usage ledger tracks every API call and keeps your budget safe.",
  },
  {
    h1: "Build multi-platform campaigns from a single idea.",
    p: "Type one core message and watch it expand into Twitter threads, LinkedIn articles, Instagram carousels, and TikTok scripts, perfectly formatted for each audience.",
  },
  {
    h1: "Generate stunning visuals that match your brand identity.",
    p: "No more generic AI art. We inject your exact brand colors, typography rules, and aesthetic guidelines into every image generation prompt for perfect consistency.",
  },
  {
    h1: "Collaborate seamlessly across your entire creative team.",
    p: "Assign roles, route drafts for review, and leave feedback directly on AI-generated assets. Build a foolproof workflow that keeps clients and creators on the same page.",
  },
  {
    h1: "Never run out of high-converting content ideas again.",
    p: "Our Smart Assistant analyzes your past engagement and industry trends to proactively suggest and draft fresh, relevant content topics tailored to your audience.",
  },
  {
    h1: "Repurpose your best content with intelligent variations.",
    p: "Take a high-performing blog post and instantly generate a week's worth of social snippets, quotes, and video scripts designed to maximize your existing assets.",
  },
  {
    h1: "Ensure brand safety with enterprise-grade oversight.",
    p: "Every generation is logged with full traceability. See exactly which AI model was used, what prompt was sent, and who approved the final asset before it went live.",
  },
  {
    h1: "Produce agency-quality video scripts in seconds.",
    p: "Stop staring at a blank page. Generate proven hooks, scene-by-scene breakdowns, and compelling voiceovers optimized for TikTok and Instagram Reels.",
  },
  {
    h1: "Fill your content gaps with smart calendar suggestions.",
    p: "Our system detects empty slots in your publishing schedule and automatically drafts context-aware posts to keep your brand's presence active and engaging.",
  },
  {
    h1: "Master local marketing with dynamic regional content.",
    p: "Run franchises or multiple locations? Easily spin up localized variations of your main campaigns with specific offers, addresses, and community-focused messaging.",
  },
  {
    h1: "Protect your reputation with built-in quality checks.",
    p: "Before any draft reaches your desk, our AI safety layer scans for off-brand tone, hallucinated claims, and broken links, ensuring only the best content survives.",
  },
  {
    h1: "Streamline your client approval process effortlessly.",
    p: "Send beautiful, interactive preview links to stakeholders. They can approve, reject, or request revisions on individual posts without ever logging into the main dashboard.",
  },
  {
    h1: "Optimize your workflow with custom automation recipes.",
    p: "Create rules like 'When a new blog is published, draft 3 tweets and 1 LinkedIn post.' Put your repetitive content distribution tasks on complete autopilot.",
  },
  {
    h1: "Unlock the power of multiple elite AI models.",
    p: "Don't settle for just one AI. We dynamically route your requests to OpenAI, Anthropic, or specialized image models to get the absolute best result for every task.",
  },
  {
    h1: "Maintain a unified brand voice across every channel.",
    p: "Whether it's a playful TikTok or a professional LinkedIn article, our AI adjusts the tone while keeping your core message and brand identity completely intact.",
  },
  {
    h1: "Track the real ROI of your AI content generation.",
    p: "Connect the dots between the cost of API calls and the engagement of your published posts. Make data-driven decisions about your content strategy and spend.",
  },
  {
    h1: "Create a living, breathing intelligence for your brand.",
    p: "The 'Brand Brain' learns from your edits over time. The more you use it, the smarter it gets at predicting exactly how you want your marketing to sound.",
  },
  {
    h1: "Experience frictionless content creation at scale.",
    p: "From the first brainstorming session to the final scheduled post, we eliminate the busywork so you can focus on strategy, community, and growing your business.",
  },
  {
    h1: "Empower your team with traceable, accountable AI.",
    p: "Replace chaos with clarity. Every piece of content carries a visible history of creation, modification, and approval, giving you total confidence in what you publish.",
  }
];

export function DynamicHeroText() {
  const [index, setIndex] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      // Fade out
      setFade(false);
      setTimeout(() => {
        // Change text while invisible, then fade back in
        setIndex((current) => (current + 1) % CONTENT_PAIRS.length);
        setFade(true);
      }, 500); // 500ms transition time for larger text blocks
    }, 5000); // 5 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className={`transition-opacity duration-500 ease-in-out ${
        fade ? "opacity-100" : "opacity-0"
      }`}
    >
      <h1 className="mt-7 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
        {CONTENT_PAIRS[index].h1}
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-8 text-white/70">
        {CONTENT_PAIRS[index].p}
      </p>
    </div>
  );
}
