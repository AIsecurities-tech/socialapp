/**
 * Server-safe constants for Pause motion (no "use client", so app/layout.tsx
 * can import the script string itself rather than a client reference).
 */
export const MOTION_KEY = "socialapp.pauseMotion";
export const MOTION_EVENT = "socialapp:motion";
/** id of the <style> the pre-paint script injects; the toggle removes it once it takes over. */
export const PREPAINT_STYLE_ID = "socialapp-motion-prepaint";

/**
 * Inline script for the root layout's <head>. If the visitor paused motion on
 * an earlier visit it injects a <style> into <head> before first paint, so the
 * hero entrance and loops never start. It deliberately does not touch <html>
 * attributes, which React hydrates and would report as a mismatch.
 */
export const MOTION_PREPAINT_SCRIPT = `(function(){try{if(localStorage.getItem(${JSON.stringify(MOTION_KEY)})!=="true")return;var s=document.createElement("style");s.id=${JSON.stringify(PREPAINT_STYLE_ID)};s.textContent="*,*::before,*::after{animation:none!important;transition:none!important}.reveal{opacity:1!important}";document.head.appendChild(s)}catch(e){}})();`;
