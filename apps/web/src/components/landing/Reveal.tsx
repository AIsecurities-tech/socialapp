"use client";
import { ElementType, ReactNode, useEffect, useRef, useState } from "react";

type RevealPhase = "off" | "pending" | "in";

/**
 * Fades content up the first time it scrolls into view.
 *
 * Purely decorative, and opt-in only after hydration. The server renders phase
 * "off", which carries no opacity rule, so the content is in the HTML and
 * visible (crawlers, JavaScript-off visitors, full-page screenshots). After
 * mount the component hides content that is below the fold ("pending") and
 * animates it in when it intersects. Content already on screen is never hidden.
 *
 * Pending content is never left invisible: a slow timer reveals anything that
 * is on screen but missed by the observer, and Pause motion / reduced motion
 * force it visible in globals.css.
 */
export function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  as?: ElementType;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [phase, setPhase] = useState<RevealPhase>("off");

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    // Respect the OS setting here too, not only in CSS.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const rect = node.getBoundingClientRect();
    const belowFold = rect.top > window.innerHeight * 0.9;
    if (!belowFold) return;

    setPhase("pending");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setPhase("in");
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    observer.observe(node);
    const failsafe = window.setInterval(() => {
      const box = node.getBoundingClientRect();
      if (box.top < window.innerHeight && box.bottom > 0) setPhase("in");
    }, 1200);
    return () => {
      observer.disconnect();
      window.clearInterval(failsafe);
    };
  }, []);

  return (
    <Tag
      ref={ref}
      data-reveal={phase}
      style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties}
      className={`reveal ${className}`}
    >
      {children}
    </Tag>
  );
}
