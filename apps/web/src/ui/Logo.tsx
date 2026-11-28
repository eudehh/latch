import { LogoMark } from "./LogoMark";
import { Wordmark } from "./Wordmark";
import styles from "./Logo.module.css";

export { LogoMark } from "./LogoMark";

export function Logo({ className }: { className?: string }) {
  return (
    <span role="img" aria-label="Latch" className={[styles.logo, className].filter(Boolean).join(" ")}>
      <LogoMark />
      <Wordmark className={styles.word} />
    </span>
  );
}
