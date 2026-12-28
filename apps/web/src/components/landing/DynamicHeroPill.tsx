"use client";

import { useEffect, useState } from "react";

const PHRASES = [
  "Brand-aware content operations",
  "AI-powered social scheduling",
  "Traceable provider workflows",
  "Intelligent campaign routing",
  "Visuals built for your brand",
  "Frictionless content approvals",
  "Reel and video script studio",
  "Multi-platform copy automation",
  "Secure credential management",
  "End-to-end content custody",
  "Cost-protected AI generation",
  "Seamless campaign recycling",
  "Instant smart calendar fills",
  "Actionable engagement analytics",
  "Rule-based automation recipes",
  "Centralized brand intelligence",
  "Enterprise-grade AI safety",
  "Bulk repurposing and scaling",
  "Transparent usage ledgers",
  "Cross-platform brand voice",
  "Context-rich AI prompts",
  "Effortless social presence",
];

export function DynamicHeroPill() {
  const [index, setIndex] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      // Fade out
      setFade(false);
      setTimeout(() => {
        // Change text while invisible, then fade back in
        setIndex((current) => (current + 1) % PHRASES.length);
        setFade(true);
      }, 300); // 300ms transition time
    }, 5000); // 5 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-sm text-white/75">
      <span aria-hidden="true" className="relative flex h-1.5 w-1.5 shrink-0">
        <span className="absolute inset-0 rounded-full bg-accent animate-pulse-ring" />
        <span className="relative h-1.5 w-1.5 rounded-full bg-accent" />
      </span>
      <span
        className={`transition-opacity duration-300 ease-in-out ${
          fade ? "opacity-100" : "opacity-0"
        }`}
      >
        {PHRASES[index]}
      </span>
    </p>
  );
}
