"use client";

import { useToasts } from "@/state/app-state";

import { ToastItem } from "./ToastItem";

/** Transaction feedback region. Polite live region: announced without stealing focus. */
export function Toasts() {
  const toasts = useToasts();
  return (
    <ol className="latch-toasts pointer-events-none relative z-50 flex max-h-[35dvh] w-full shrink-0 flex-col gap-2 overflow-y-auto px-4 py-2 empty:hidden sm:fixed sm:right-4 sm:bottom-4 sm:w-[min(24rem,calc(100vw-2rem))] sm:px-0 sm:py-0" aria-live="polite" aria-label="Transaction status">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </ol>
  );
}
