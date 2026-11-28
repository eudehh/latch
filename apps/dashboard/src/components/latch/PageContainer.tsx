import type { ReactNode } from "react";

export function PageContainer({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-400 flex-col gap-8 px-6 pt-6 pb-[max(--spacing(8),env(safe-area-inset-bottom))] wrap-anywhere" aria-label={label}>
      {children}
    </div>
  );
}
