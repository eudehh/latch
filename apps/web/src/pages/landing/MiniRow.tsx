import { Check, Clock, X } from "lucide-react";

import styles from "./MiniRow.module.css";

const ICONS = { ok: Check, wait: Clock, stop: X } as const;

export function MiniRow({ label, value, tone }: { label: string; value: string; tone: keyof typeof ICONS }) {
  const Glyph = ICONS[tone];
  return (
    <li className={styles.row}>
      <span>{label}</span>
      <span className={`${styles.value} ${styles[tone]}`}>
        <Glyph size={14} strokeWidth={2} aria-hidden="true" />
        {value}
      </span>
    </li>
  );
}
