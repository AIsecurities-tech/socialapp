import * as React from "react";
import { Search } from "lucide-react";
import { cn } from "../../utils/cn";
import { Input, type InputProps } from "./Input";

export const SearchInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <Search className="h-4 w-4 text-ink-muted" />
        </div>
        <Input
          type="search"
          className={cn("pl-9", className)}
          ref={ref}
          {...props}
        />
      </div>
    );
  }
);
SearchInput.displayName = "SearchInput";
