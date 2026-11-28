import { AlertTriangle, CircleDashed, Clock, ShieldCheck, Snowflake, type LucideIcon } from "lucide-react";

import type { Tone } from "@/domain/protection";
import { cn } from "@/lib/utils";

const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  protected: "bg-protected-wash text-protected-ink",
  pending: "bg-pending-wash text-pending-ink",
  emergency: "bg-emergency-wash text-emergency-ink",
};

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
  const Glyph = icon === "frozen" ? Snowflake : (icon ?? DEFAULT_ICON[tone]);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full leading-5 font-medium whitespace-nowrap",
        size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm",
        TONE_CLASS[tone],
      )}
    >
      <Glyph aria-hidden className={size === "sm" ? "size-3.5" : "size-4"} strokeWidth={1.75} />
      {children}
    </span>
  );
}
