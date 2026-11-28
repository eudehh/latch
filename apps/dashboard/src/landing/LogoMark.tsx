import { LOGO_BODY, LOGO_SHACKLE, LOGO_VIEWBOX } from "./logo-paths";

export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox={LOGO_VIEWBOX} fill="currentColor" aria-hidden className={className}>
      <path d={LOGO_BODY} />
      <path d={LOGO_SHACKLE} />
    </svg>
  );
}
