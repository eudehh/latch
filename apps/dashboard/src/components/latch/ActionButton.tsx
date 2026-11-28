"use client";

import { Loader2 } from "lucide-react";
import { useId, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ActionButtonProps extends ComponentProps<typeof Button> {
  loading?: boolean;
  /** Why the action is unavailable. Disables the button and is announced to assistive tech. */
  disabledReason?: string;
}

export function ActionButton({ loading, disabledReason, disabled, onClick, children, className, type = "button", ...rest }: ActionButtonProps) {
  const reasonId = useId();
  const blocked = disabled || !!disabledReason || loading;
  return (
    <>
      <Button
        type={type}
        // aria-disabled (not disabled) keeps it focusable so the reason can be discovered.
        aria-disabled={blocked || undefined}
        aria-busy={loading || undefined}
        aria-describedby={disabledReason ? reasonId : undefined}
        title={disabledReason}
        className={cn("aria-disabled:cursor-not-allowed aria-disabled:opacity-50", className)}
        onClick={blocked ? (event) => event.preventDefault() : onClick}
        {...rest}
      >
        {loading ? <Loader2 aria-hidden className="animate-spin" /> : null}
        {children}
      </Button>
      {disabledReason ? (
        <span id={reasonId} className="sr-only">
          {disabledReason}
        </span>
      ) : null}
    </>
  );
}
