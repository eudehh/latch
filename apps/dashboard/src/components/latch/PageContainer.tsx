import type { ReactNode } from "react";

export function PageContainer({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="flex flex-col gap-8 p-4 md:p-6" aria-label={label}>
      {children}
    </div>
  );
}
