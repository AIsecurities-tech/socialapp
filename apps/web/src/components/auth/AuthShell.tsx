import Link from "next/link";
import { ReactNode } from "react";
import { AuthBackdrop } from "./AuthBackdrop";
import { SupportBubble } from "./SupportBubble";

const MENU = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/#features" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Contact", href: "/#contact" },
];

const FOOTER_LINKS = [
  { label: "Privacy", href: "/#about" },
  { label: "Terms of Service", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

export interface AuthShellProps {
  children: ReactNode;
  /** Optional links shown at the right of the header (e.g. Create account). */
  headerActions?: ReactNode;
}

/**
 * Auth page shell: one shared background scene with the menu across the top and
 * the form card floating on the right.
 *
 * The left side is deliberately just the illustration. Copy there sat on top of
 * the scene's cards and figures, and no amount of z-index fixes the fact that
 * two things were competing for the same space — so the scene keeps it.
 *
 * The header carries no Log in / Sign up buttons: on these two pages they would
 * point at the page you are already on, or duplicate the link already sitting
 * inside the card.
 *
 * Height is driven by content via `min-h`. Stacking `min-h-dvh` on a parent and
 * its children is what previously produced a scrollbar on a page that should
 * have fitted exactly.
 */
export function AuthShell({ children, headerActions }: AuthShellProps) {
  return (
    <div className="min-h-dvh bg-primary-900 p-0 lg:p-5">
      <div className="relative isolate flex min-h-dvh flex-col overflow-hidden text-white lg:min-h-[calc(100dvh-2.5rem)] lg:rounded-[1.75rem]">
        <AuthBackdrop />

        {/* ------------------------------------------------ top menu ------ */}
        <header className="relative z-20 px-5 pt-6 sm:px-8 lg:px-10">
          {/* Three columns rather than justify-between: the empty third column
              balances the logo, so the menu is centred on the page instead of
              drifting toward whichever side has less content. */}
          <nav
            aria-label="Site"
            className="mx-auto flex max-w-[100rem] flex-col items-center gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6"
          >
            <Link href="/" className="font-display text-2xl font-semibold tracking-tight lg:justify-self-start">
              SocialApp
            </Link>

            <ul className="flex flex-wrap justify-center gap-x-7 gap-y-1 text-base text-white/75 lg:gap-9">
              {MENU.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-1 lg:justify-self-end">{headerActions}</div>
          </nav>
        </header>

        {/* --------------------------------------------------- content ----- */}
        <div className="relative z-10 flex flex-1 items-center px-5 py-10 sm:px-8 lg:px-10 lg:py-8">
          <div className="mx-auto grid w-full max-w-[100rem] gap-10 lg:grid-cols-[1fr_26rem] xl:grid-cols-[1fr_28rem]">
            {/* Left cell is intentionally empty — the backdrop scene fills it,
                and it reserves the height the illustration needs to read. */}
            <div aria-hidden="true" className="hidden min-h-[26rem] lg:block" />

            <div className="w-full justify-self-center lg:justify-self-end">{children}</div>
          </div>
        </div>

        {/* ---------------------------------------------------- footer ----- */}
        <footer className="relative z-20 px-5 pb-5 sm:px-8 lg:px-10 lg:pb-6">
          <div className="mx-auto flex max-w-[100rem] flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SupportBubble />

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/70 sm:justify-end">
              <span>© {new Date().getFullYear()} SocialApp</span>
              {FOOTER_LINKS.map((link) => (
                <Link key={link.label} href={link.href} className="transition-colors hover:text-white">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
