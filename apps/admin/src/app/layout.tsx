import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "SocialApp Admin", description: "SocialApp operations control panel" };

/** The panel's type is fixed, so both families load in one stylesheet request. */
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@400;500;600;700&display=swap";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONT_HREF} />
      </head>
      <body className="min-h-screen bg-surface font-body text-ink antialiased">{children}</body>
    </html>
  );
}
