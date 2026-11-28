import type { ReactNode } from "react";

import { SampleBadge } from "./SampleBadge";

import styles from "./MiniWidget.module.css";

/** A floating sample UI card inside a bento. Values are illustrative, so the badge is always shown. */
export function MiniWidget({ label, children, tilt = false }: { label: string; children: ReactNode; tilt?: boolean }) {
  return (
    <div className={`${styles.widget} ${tilt ? styles.tilt : ""}`}>
      <div className={styles.top}>
        <span>{label}</span>
        <SampleBadge />
      </div>
      {children}
    </div>
  );
}
