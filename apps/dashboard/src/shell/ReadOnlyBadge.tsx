"use client";

import { EyeIcon } from "lucide-react";

import { useWatchTarget } from "@/queries/hooks";

export function ReadOnlyBadge() {
  const target = useWatchTarget();
  if (!target) return null;
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-lavender px-2.5 py-0.5 text-xs font-medium text-foreground">
      <EyeIcon aria-hidden className="size-3.5 shrink-0" />
      Viewing read-only
    </span>
  );
}
