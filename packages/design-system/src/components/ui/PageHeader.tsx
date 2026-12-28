import * as React from "react";
import { cn } from "../../utils/cn";

export interface PageHeaderProps extends React.HTMLAttributes<HTMLHeadingElement> {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  className,
  ...props
}: PageHeaderProps) {
  return (
    <header className={cn("mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)} {...props}>
      <div>
        {eyebrow && <p className="text-sm font-medium text-primary-700">{eyebrow}</p>}
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </header>
  );
}
