import { RotateCw } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { Button } from "./Button";
import { ContourGlyph } from "./ContourGlyph";
import { Icon } from "./Icon";
import styles from "./Feedback.module.css";

/** Loading placeholder shaped like the content it replaces (never a centered spinner). */
export function Skeleton({ width = "100%", height = "1em", radius, style }: { width?: string; height?: string; radius?: string; style?: CSSProperties }) {
  return <span className={styles.skeleton} style={{ width, height, borderRadius: radius, ...style }} aria-hidden />;
}

/** Empty states teach: what this area is for, and the one action that fills it. */
export function EmptyState({ title, children, action, seed = "veto-empty" }: { title: string; children?: ReactNode; action?: ReactNode; seed?: string }) {
  return (
    <div className={styles.empty}>
      <ContourGlyph seed={seed} size={56} rings={4} strokeWidth={2.4} className={styles.emptyArt} />
      <h3 className={styles.emptyTitle}>{title}</h3>
      {children && <p className={styles.emptyBody}>{children}</p>}
      {action}
    </div>
  );
}

/** Errors name the problem and the recovery. */
export function ErrorState({ title, children, onRetry }: { title: string; children?: ReactNode; onRetry?: () => void }) {
  return (
    <div className={styles.error} role="alert">
      <h3 className={styles.emptyTitle}>{title}</h3>
      {children && <p className={styles.emptyBody}>{children}</p>}
      {onRetry && (
        <Button size="sm" onClick={onRetry} icon={<Icon as={RotateCw} size={14} />}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Labels data that is not real. Required wherever sample/mock data is shown. */
export function SampleBadge({ children = "Sample data" }: { children?: string }) {
  return <span className={styles.sample}>{children}</span>;
}
