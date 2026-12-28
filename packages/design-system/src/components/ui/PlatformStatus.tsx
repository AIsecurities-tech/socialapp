import * as React from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CircleCheckBig,
  Eye,
  FilePen,
  Loader2,
  Send,
  XCircle,
} from "lucide-react";
import { cn } from "../../utils/cn";

/**
 * Human-readable platform and status display.
 *
 * The content table previously printed raw Prisma enums ("INSTAGRAM", "FAILED")
 * in caps, and status was carried by colour alone. Both are fixed here: each
 * status pairs an icon with a label so it is not colour-dependent, which is the
 * WCAG 2.2 requirement the redesign plan sets out.
 *
 * Platform colours are intentionally fixed brand values, not themeable tokens.
 */

export type Platform =
  | "INSTAGRAM"
  | "FACEBOOK"
  | "LINKEDIN"
  | "X"
  | "TIKTOK"
  | "PINTEREST"
  | "GOOGLE_BUSINESS"
  | "YOUTUBE";

export const PLATFORM_META: Record<Platform, { label: string; color: string }> = {
  INSTAGRAM: { label: "Instagram", color: "#E1306C" },
  FACEBOOK: { label: "Facebook", color: "#1877F2" },
  LINKEDIN: { label: "LinkedIn", color: "#0A66C2" },
  X: { label: "X", color: "#0F1419" },
  TIKTOK: { label: "TikTok", color: "#000000" },
  PINTEREST: { label: "Pinterest", color: "#E60023" },
  GOOGLE_BUSINESS: { label: "Google Business", color: "#4285F4" },
  YOUTUBE: { label: "YouTube", color: "#FF0000" },
};

export function platformLabel(platform: string): string {
  return PLATFORM_META[platform as Platform]?.label ?? titleCase(platform);
}

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/[_\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function PlatformDot({ platform, className }: { platform: string; className?: string }) {
  const meta = PLATFORM_META[platform as Platform];
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block h-2 w-2 shrink-0 rounded-full", className)}
      style={{ backgroundColor: meta?.color ?? "hsl(var(--ink-muted))" }}
    />
  );
}

export function PlatformChip({
  platform,
  size = "md",
  className,
}: {
  platform: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const label = platformLabel(platform);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-raised font-medium text-ink",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        className
      )}
    >
      <PlatformDot platform={platform} />
      {label}
    </span>
  );
}

export type PostStatus =
  | "DRAFT"
  | "GENERATING"
  | "REVIEW"
  | "APPROVED"
  | "SCHEDULED"
  | "PUBLISHING"
  | "PUBLISHED"
  | "FAILED"
  | "REJECTED";

type StatusTone = "neutral" | "info" | "warning" | "primary" | "success" | "danger";

const STATUS_META: Record<
  PostStatus,
  { label: string; tone: StatusTone; icon: React.ComponentType<{ className?: string }>; spin?: boolean }
> = {
  DRAFT: { label: "Draft", tone: "neutral", icon: FilePen },
  GENERATING: { label: "Generating", tone: "info", icon: Loader2, spin: true },
  REVIEW: { label: "In review", tone: "warning", icon: Eye },
  APPROVED: { label: "Approved", tone: "primary", icon: CheckCircle2 },
  SCHEDULED: { label: "Scheduled", tone: "info", icon: CalendarClock },
  PUBLISHING: { label: "Publishing", tone: "info", icon: Send, spin: true },
  PUBLISHED: { label: "Published", tone: "success", icon: CircleCheckBig },
  FAILED: { label: "Failed", tone: "danger", icon: AlertTriangle },
  REJECTED: { label: "Rejected", tone: "neutral", icon: XCircle },
};

const TONE_CLASS: Record<StatusTone, string> = {
  neutral: "border-border bg-surface-sunken text-ink-muted",
  info: "border-info-500/25 bg-info-50 text-info-800",
  warning: "border-warning-500/25 bg-warning-50 text-warning-800",
  primary: "border-primary-200 bg-primary-50 text-primary-800",
  success: "border-success-500/25 bg-success-50 text-success-800",
  danger: "border-error-500/25 bg-error-50 text-error-800",
};

export function StatusPill({
  status,
  className,
  showIcon = true,
}: {
  status: string;
  className?: string;
  showIcon?: boolean;
}) {
  const meta = STATUS_META[status as PostStatus];
  if (!meta) {
    return (
      <span className={cn("inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium", TONE_CLASS.neutral, className)}>
        {titleCase(status)}
      </span>
    );
  }
  const Glyph = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        TONE_CLASS[meta.tone],
        className
      )}
    >
      {showIcon && <Glyph className={cn("h-3.5 w-3.5 shrink-0", meta.spin && "animate-spin")} />}
      {meta.label}
    </span>
  );
}