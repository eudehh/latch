import { forwardRef, useId, type ButtonHTMLAttributes, type ReactNode } from "react";

import styles from "./Button.module.css";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  /** Why the action is unavailable. Disables the button and is announced to assistive tech. */
  disabledReason?: string;
  icon?: ReactNode;
  trailingIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", loading, disabledReason, icon, trailingIcon, className, children, disabled, type = "button", onClick, ...rest },
  ref,
) {
  const reasonId = useId();
  const isDisabled = disabled || !!disabledReason || loading;
  return (
    <>
      <button
        ref={ref}
        type={type}
        className={[styles.button, styles[variant], styles[size], className].filter(Boolean).join(" ")}
        // aria-disabled (not disabled) keeps it focusable so the reason can be discovered.
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        aria-describedby={disabledReason ? reasonId : undefined}
        title={disabledReason}
        onClick={isDisabled ? (e) => e.preventDefault() : onClick}
        {...rest}
      >
        {loading ? <span className={styles.spinner} aria-hidden /> : icon}
        {children && <span className={styles.label}>{children}</span>}
        {!loading && trailingIcon}
      </button>
      {disabledReason && (
        <span id={reasonId} className="visually-hidden">
          {disabledReason}
        </span>
      )}
    </>
  );
});
