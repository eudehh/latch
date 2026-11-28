import { useId, type InputHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  hint?: ReactNode;
  error?: string;
  suffix?: ReactNode;
}

export function Field({ label, hint, error, suffix, id, className, ...rest }: FieldProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const hintId = `${inputId}-hint`;
  const errId = `${inputId}-err`;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <div
        className={cn(
          "flex h-10 items-center rounded-lg border border-input bg-background px-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring max-sm:h-12 pointer-coarse:h-12",
          error && "border-emergency",
        )}
      >
        <input
          id={inputId}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground read-only:text-muted-foreground disabled:opacity-60 max-sm:min-h-11 pointer-coarse:min-h-11 md:text-sm"
          aria-invalid={error ? true : undefined}
          aria-describedby={[hint && hintId, error && errId].filter(Boolean).join(" ") || undefined}
          {...rest}
        />
        {suffix ? <span className="ml-2 shrink-0 text-sm text-muted-foreground">{suffix}</span> : null}
      </div>
      {error ? (
        <p id={errId} className="text-xs text-emergency-ink">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
