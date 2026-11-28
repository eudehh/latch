"use client";

import { useState } from "react";

import { LOGO_BODY, LOGO_SHACKLE } from "@/landing/logo-paths";

import styles from "./UnlockSplash.module.css";

// Extra room above the mark so the shackle can lift without being clipped.
const SPLASH_VIEWBOX = "0 -110 548 685";

export function UnlockSplash() {
  const [done, setDone] = useState(false);
  if (done) return null;

  return (
    <div className={styles.splash} aria-hidden="true" onAnimationEnd={(event) => { if (event.target === event.currentTarget) setDone(true); }}>
      <svg className={styles.mark} viewBox={SPLASH_VIEWBOX} fill="currentColor">
        <path className={styles.body} d={LOGO_BODY} />
        <path className={styles.shackle} d={LOGO_SHACKLE} />
      </svg>
    </div>
  );
}
