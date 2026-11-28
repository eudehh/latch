import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function CardHeader({ title, action, className }: { title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", className)}>
      <h2 className="min-w-0 text-lg leading-6 font-medium text-foreground">{title}</h2>
      {action ? <div className="flex shrink-0 items-center gap-2 text-sm font-medium text-foreground/80">{action}</div> : null}
    </div>
  );
}
