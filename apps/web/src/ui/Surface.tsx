import type { ElementType, HTMLAttributes, ReactNode } from "react";

import styles from "./Surface.module.css";

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  /** 1 = panel, 2 = row/field inside a panel, 3 = floating (nav, menus, dialogs). */
  level?: 1 | 2 | 3;
  as?: ElementType;
  padded?: boolean;
  children?: ReactNode;
}

/**
 * Liquid glass. The effect is specific, not decorative: blur + saturation lets the
 * atmosphere read through while a rim highlight (refraction at the edge) separates
 * the layer from what is behind it. Solid fallback when blur or transparency is off.
 */
export function Surface({ level = 1, as: Tag = "div", padded = true, className, children, ...rest }: SurfaceProps) {
  return (
    <Tag className={[styles.surface, styles[`l${level}`], padded && styles.padded, className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </Tag>
  );
}
