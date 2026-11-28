"use client";

import { useToasts } from "@/state/app-state";

import { ToastItem } from "./ToastItem";

/** Transaction feedback region. Polite live region: announced without stealing focus. */
export function Toasts() {
  const toasts = useToasts();
  return (
    <ol className="fixed right-4 bottom-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite" aria-label="Transaction status">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </ol>
  );
}
