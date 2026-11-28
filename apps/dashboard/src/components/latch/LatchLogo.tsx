import { cn } from "@/lib/utils";

/** Wordmark only: a latch bar over the name, no borrowed brand mark. */
export function LatchLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-foreground", className)}>
      <svg viewBox="0 0 28 28" aria-hidden className="size-7 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
        <rect x="4" y="12" width="20" height="12" rx="3.5" />
        <path d="M9 12V9a5 5 0 0 1 9.6-2" />
        <path d="M14 16.5v3" />
      </svg>
      <span className="text-xl font-medium tracking-[-0.03em]">Latch</span>
    </span>
  );
}
