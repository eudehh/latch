import { contourPaths } from "./contour";

export interface ContourGlyphProps {
  seed: string;
  size?: number;
  rings?: number;
  strokeWidth?: number;
  className?: string;
  title?: string;
}

/** The brand's organic contour, grown deterministically from a seed (e.g. an address). */
export function ContourGlyph({ seed, size = 32, rings = 3, strokeWidth = 4.2, className, title }: ContourGlyphProps) {
  const paths = contourPaths(seed, rings);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
