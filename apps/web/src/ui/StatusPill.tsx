import { AlertTriangle, CircleDashed, Clock, ShieldCheck, Snowflake, type LucideIcon } from "lucide-react";

import type { Tone } from "@/domain/protection";

import { Icon } from "./Icon";
import styles from "./StatusPill.module.css";

const DEFAULT_ICON: Record<Tone, LucideIcon> = {
  neutral: CircleDashed,
  protected: ShieldCheck,
  pending: Clock,
  emergency: AlertTriangle,
};

/** State is never color alone: every pill pairs a tone with an icon and words. */
export function StatusPill({
  tone,
  children,
  icon,
  size = "md",
}: {
  tone: Tone;
  children: string;
  icon?: LucideIcon | "frozen";
  size?: "sm" | "md";
}) {
  const glyph = icon === "frozen" ? Snowflake : (icon ?? DEFAULT_ICON[tone]);
  return (
    <span className={[styles.pill, styles[tone], styles[size]].join(" ")}>
      <Icon as={glyph} size={size === "sm" ? 13 : 15} />
      {children}
    </span>
  );
}

/** A small live indicator dot with a text label (e.g. "Online"). */
export function StatusDot({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span className={styles.dotWrap}>
      <span className={[styles.dot, styles[`dot-${tone}`]].join(" ")} aria-hidden />
      {label}
    </span>
  );
}
