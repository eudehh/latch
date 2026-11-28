import styles from "./Atmosphere.module.css";

/**
 * The pearlescent field behind every surface. Pure CSS, fixed, non-interactive:
 * glass panels refract it, so hierarchy reads through light, not boxes.
 * `variant="hero"` gives the public page larger, closer orbs.
 */
export function Atmosphere({ variant = "app" }: { variant?: "app" | "hero" }) {
  return (
    <div className={[styles.atmosphere, styles[variant]].join(" ")} aria-hidden>
      <div className={styles.field} />
      <div className={[styles.orb, styles.orbA].join(" ")} />
      <div className={[styles.orb, styles.orbB].join(" ")} />
      <div className={styles.grain} />
    </div>
  );
}
