import type { LucideIcon, LucideProps } from "lucide-react";

/** One icon voice everywhere: thin monochrome strokes, sized from the type scale. */
export function Icon({ as: Glyph, size = 18, ...rest }: { as: LucideIcon } & LucideProps) {
  return <Glyph size={size} strokeWidth={1.5} aria-hidden {...rest} />;
}
