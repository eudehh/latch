import type { ReactNode } from "react";

export function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-border/60 py-3 first:border-t-0 sm:grid-cols-[10rem_1fr]">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 flex-col gap-1 text-sm [overflow-wrap:anywhere] [&>span]:max-w-full">{children}</dd>
    </div>
  );
}
