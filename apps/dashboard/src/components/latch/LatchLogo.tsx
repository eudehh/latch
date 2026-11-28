import { LogoMark } from "@/landing/LogoMark";
import { Wordmark } from "@/landing/Wordmark";
import { cn } from "@/lib/utils";

export function LatchLogo({ className }: { className?: string }) {
  return (
    <span role="img" aria-label="Latch" className={cn("inline-flex items-center gap-2.5 text-foreground", className)}>
      <LogoMark className="shrink-0" />
      <Wordmark className="shrink-0" />
    </span>
  );
}
