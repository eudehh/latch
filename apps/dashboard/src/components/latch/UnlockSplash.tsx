"use client";

import { useEffect, useState } from "react";

import { LOGO_BODY, LOGO_SHACKLE } from "@/landing/logo-paths";

import styles from "./UnlockSplash.module.css";

// Extra room above the mark so the shackle can lift without being clipped.
const SPLASH_VIEWBOX = "0 -110 548 685";

// Reduced-motion rules can drop the CSS animation, and then animationend never fires.
const SPLASH_LIMIT_MS = 2_200;

export function UnlockSplash() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDone(true), SPLASH_LIMIT_MS);
    return () => window.clearTimeout(timer);
  }, []);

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
