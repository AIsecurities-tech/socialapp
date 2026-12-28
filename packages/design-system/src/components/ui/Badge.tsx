import * as React from "react";
import { cn } from "../../utils/cn";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "success" | "warning" | "danger" | "outline";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-primary-700",
        {
          "border-transparent bg-primary-700 text-white": variant === "default",
          "border-transparent bg-surface-raised text-ink": variant === "secondary",
          "border-transparent bg-success text-white": variant === "success",
          "border-transparent bg-warning text-white": variant === "warning",
          "border-transparent bg-error text-white": variant === "danger",
          "text-ink": variant === "outline",
        },
        className
      )}
      {...props}
    />
  );
}
