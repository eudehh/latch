import { useId } from "react";

import { ContourGlyph } from "@/ui/ContourGlyph";

import styles from "./Engraving.module.css";

export type EngravingKind = "vault" | "alert" | "rescue";

export function Engraving({ kind, className = "" }: { kind: EngravingKind; className?: string }) {
  const id = useId().replaceAll(":", "");
  return (
    <div aria-hidden="true" className={`${styles.art} ${className}`}>
      <ContourGlyph seed={`veto-engraving-${kind}`} rings={22} strokeWidth={0.16} className={styles.contour} />
      <svg viewBox="0 0 360 300" fill="none" stroke="currentColor" strokeWidth="1" className={styles.drawing}>
        <defs>
          <pattern id={`${id}-hatch`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <path d="M0 0V5" stroke="currentColor" strokeWidth="0.6" />
          </pattern>
          <pattern id={`${id}-dots`} width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.55" fill="currentColor" stroke="none" />
          </pattern>
        </defs>
        {kind === "vault" && <>
          <path d="M78 62 240 38 282 69v180L120 273l-42-31Z" fill={`url(#${id}-hatch)`} />
          <path d="m78 62 42 32 162-25M120 94v179" />
          <path d="m136 108 130-20v143l-130 20Z" fill="var(--casa-warm)" strokeWidth="1.5" />
          <path d="m144 116 114-18v126l-114 18Z" fill={`url(#${id}-dots)`} />
          <ellipse cx="201" cy="170" rx="39" ry="44" fill="var(--casa-warm)" strokeWidth="1.5" />
          <ellipse cx="201" cy="170" rx="31" ry="36" fill={`url(#${id}-hatch)`} />
          <ellipse cx="201" cy="170" rx="9" ry="11" fill="var(--casa-warm)" />
          <path d="m201 159 0-20m9 31 20-3m-29 14 0 20m-9-31-21 3M127 119v22m0 68v22" strokeWidth="3" />
          <path d="m85 88 25 20m-25-8 25 20m-25-8 25 20m-25-8 25 20m-25-8 25 20m-25-8 25 20m-25-8 25 20m-25-8 25 20m-25-8 25 20m-25-8 25 20m-25-8 25 20m-25-8 25 20" strokeWidth="0.5" />
        </>}
        {kind === "alert" && <>
          <path d="M128 44h104l24 18v190H128Z" fill={`url(#${id}-hatch)`} />
          <rect x="110" y="44" width="128" height="208" rx="18" fill="var(--casa-warm)" strokeWidth="1.5" />
          <rect x="119" y="53" width="110" height="188" rx="11" fill={`url(#${id}-dots)`} />
          <path d="M157 62h34" strokeWidth="4" strokeLinecap="round" />
          <circle cx="174" cy="146" r="41" fill="var(--casa-warm)" strokeWidth="1.5" />
          <circle cx="174" cy="146" r="34" fill={`url(#${id}-hatch)`} />
          <path d="M174 122v25l16 10" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M92 108c-16 16-16 48 0 64m-13-78c-25 25-25 67 0 92m177-78c16 16 16 48 0 64m13-78c25 25 25 67 0 92M145 216h58" />
        </>}
        {kind === "rescue" && <>
          <path d="M121 116V86a59 59 0 0 1 118 0v30h-22V86a37 37 0 0 0-74 0v30Z" fill={`url(#${id}-hatch)`} strokeWidth="1.5" />
          <path d="m111 116 128-12 25 20v119l-128 14-25-20Z" fill={`url(#${id}-hatch)`} />
          <path d="m111 116 25 21 128-13M136 137v120" />
          <path d="m147 147 103-11v97l-103 12Z" fill={`url(#${id}-dots)`} />
          <circle cx="198" cy="178" r="15" fill="var(--casa-warm)" strokeWidth="1.5" />
          <path d="m193 190-4 24 19-2-5-23" fill="var(--casa-warm)" />
          <path d="M66 166v47h29m-12-11 12 11-12 11M277 158v-47h-25m12 11-12-11 12-11" strokeWidth="1.5" />
        </>}
      </svg>
    </div>
  );
}
