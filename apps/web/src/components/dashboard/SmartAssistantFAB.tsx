"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

/**
 * Smart assistant: a header button plus a popover panel.
 *
 * It is deliberately not a floating action button. A fixed bottom-right
 * button covered the Generate buttons on the create pages and the calendar
 * toolbar at 390px. In the header it takes part in layout and covers nothing.
 *
 * The panel is position:fixed but rendered inside the sticky header, whose
 * z-30 creates the stacking context, so the mobile menu overlay (z-40) and
 * sheet (z-50) always paint above it. It also closes on outside press and on
 * navigation so it never lingers over the page's own controls.
 */
export function SmartAssistantFAB() {
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; text: string }>>([]);
  const router = useRouter();
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => setIsOpen(false), [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isOpen]);

  const handleSend = async () => {
    if (!prompt.trim()) return;
    
    setMessages((prev) => [...prev, { role: "user", text: prompt }]);
    setIsGenerating(true);
    setPrompt("");

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      if (!res.ok) throw new Error("Assistant request failed");
      const { result } = await res.json();

      setMessages((prev) => [...prev, { role: "assistant", text: result.suggestedText }]);

      // Route the user based on the action
      setTimeout(() => {
        switch (result.action) {
          case "CREATE_POST":
          case "IDEAS":
          case "IMPROVE":
          case "REPURPOSE":
            router.push(`/dashboard/content/create?intent=${result.action}&topic=${encodeURIComponent(result.extractedTopics?.join(",") || "")}`);
            setIsOpen(false);
            break;
          case "CREATE_CAMPAIGN":
            router.push(`/dashboard/ai-marketing/campaigns?intent=assistant&topic=${encodeURIComponent(result.extractedTopics?.join(",") || "")}`);
            setIsOpen(false);
            break;
          case "CREATE_IMAGE":
            router.push(`/dashboard/content/creative?intent=assistant&topic=${encodeURIComponent(result.extractedTopics?.join(",") || "")}`);
            setIsOpen(false);
            break;
          case "SCHEDULE":
            router.push(`/dashboard/calendar`);
            setIsOpen(false);
            break;
        }
      }, 1500);

    } catch (err) {
      console.error(err);
      setMessages((prev) => [...prev, { role: "assistant", text: "Sorry, I ran into an error processing that request." }]);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls="smart-assistant-panel"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink/15 bg-surface-raised px-2.5 text-sm font-medium text-ink transition-colors hover:bg-ink/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:px-3"
      >
        <Sparkles className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
        <span className="hidden sm:inline">Assistant</span>
        <span className="sr-only sm:hidden">Smart Assistant</span>
      </button>
      {isOpen && (
        <div
          ref={panelRef}
          id="smart-assistant-panel"
          role="dialog"
          aria-label="Smart Content Assistant"
          className="fixed right-[max(1rem,env(safe-area-inset-right))] top-[4.25rem] z-50 flex max-h-[calc(100dvh-5.25rem-env(safe-area-inset-bottom))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-2xl"
        >
          <div className="bg-primary-900 p-4 text-white">
            <h3 className="font-display text-lg font-semibold">Smart Content Assistant</h3>
            <p className="text-sm text-white/70">What would you like to create today?</p>
          </div>
          
          <div className="flex h-80 min-h-0 shrink flex-col gap-3 overflow-y-auto bg-surface p-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-ink-muted">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-2 h-8 w-8 opacity-50">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <p className="text-sm">Try saying:</p>
                <div className="mt-2 flex flex-col gap-2">
                  <button onClick={() => setPrompt("Create a weekend promotion.")} className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-primary-600 shadow-sm border border-ink/10">"Create a weekend promotion."</button>
                  <button onClick={() => setPrompt("Make this product into a carousel.")} className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-primary-600 shadow-sm border border-ink/10">"Make this product into a carousel."</button>
                </div>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={"max-w-[85%] rounded-2xl px-4 py-2 text-sm " + (msg.role === 'user' ? 'self-end bg-accent text-white rounded-br-none' : 'self-start bg-white border border-ink/10 text-ink rounded-bl-none')}>
                  {msg.text}
                </div>
              ))
            )}
            {isGenerating && (
              <div className="self-start rounded-2xl rounded-bl-none border border-ink/10 bg-white px-4 py-2 text-sm text-ink-muted">
                <span className="flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink/30" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink/30 delay-100" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink/30 delay-200" />
                </span>
              </div>
            )}
          </div>

          <div className="border-t border-ink/10 bg-white p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask me to create anything..."
                className="w-full rounded-xl bg-surface px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink-muted focus:ring-1 focus:ring-accent"
                disabled={isGenerating}
              />
              <button
                type="submit"
                disabled={!prompt.trim() || isGenerating}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-900 text-white transition-colors hover:bg-primary-800 disabled:opacity-50"
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5">
                  <path d="M18 2L10 20l-3-9-9-3 20-10z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
