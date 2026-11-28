import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Empty states teach: what this area is for, and the one action that fills it. */
export function EmptyState({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-lavender text-indigo">
        <Icon aria-hidden className="size-6" strokeWidth={1.75} />
      </span>
      <h3 className="text-base font-medium text-foreground">{title}</h3>
      {children ? <p className="max-w-md text-sm leading-relaxed wrap-anywhere text-muted-foreground">{children}</p> : null}
      {action}
    </div>
  );
}
