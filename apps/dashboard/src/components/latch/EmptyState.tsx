import type { ReactNode } from "react";

import { ContourGlyph } from "./ContourGlyph";

/** Empty states teach: what this area is for, and the one action that fills it. */
export function EmptyState({ title, children, action, seed = "latch-empty" }: { title: string; children?: ReactNode; action?: ReactNode; seed?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <ContourGlyph seed={seed} size={52} rings={4} strokeWidth={2.4} className="text-indigo/60" />
      <h3 className="text-base font-medium text-foreground">{title}</h3>
      {children ? <p className="max-w-md text-sm text-muted-foreground">{children}</p> : null}
      {action}
    </div>
  );
}
