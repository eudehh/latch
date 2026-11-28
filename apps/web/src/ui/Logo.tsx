import styles from "./Logo.module.css";

/**
 * VETO mark: three nested organic contours + "Veto" wordmark.
 * Hand-drawn approximation of `Veto Flow Logo and Organic Contours.png`;
 * replace with the official vector when available.
 */
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth={5.5} strokeLinejoin="round" aria-hidden className={className}>
      <path d="M12 58C8 40 22 28 38 22C52 16 62 6 74 12C86 18 82 34 86 46C90 58 96 68 88 80C80 92 62 86 50 82C38 78 16 76 12 58Z" />
      <path d="M24 56C22 44 32 36 42 32C52 28 60 22 68 26C76 30 74 42 76 50C78 60 82 68 74 74C66 80 56 74 48 72C38 70 26 66 24 56Z" />
      <path d="M36 54C35 47 40 42 46 40C52 38 58 36 62 40C66 44 64 50 66 56C68 62 64 66 58 64C52 62 48 62 44 61C40 60 37 58 36 54Z" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={[styles.logo, className].filter(Boolean).join(" ")}>
      <LogoMark />
      <span className={styles.word}>Veto</span>
    </span>
  );
}
