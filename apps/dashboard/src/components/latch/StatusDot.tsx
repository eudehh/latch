import type { Tone } from "@/domain/protection";
import { cn } from "@/lib/utils";

const DOT: Record<Tone, string> = {
  neutral: "bg-muted-foreground",
  protected: "bg-protected",
  pending: "bg-pending",
  emergency: "bg-emergency",
};

export function StatusDot({ tone, label, className }: { tone: Tone; label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground", className)}>
      <span aria-hidden className={cn("size-1.5 rounded-full", DOT[tone])} />
      <span className="text-foreground/80">{label}</span>
    </span>
  );
}
