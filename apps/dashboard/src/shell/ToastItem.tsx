"use client";

import { AlertCircle, Check, ExternalLink, Loader, X } from "lucide-react";
import { useEffect } from "react";

import { explorerUrl } from "@/integrations/config";
import { useIntegrations } from "@/integrations/providers";
import { cn } from "@/lib/utils";
import { dismissToast, type TxToast } from "@/state/app-state";

const PHASE_LABEL = { signing: "Waiting for signature", confirming: "Confirming", confirmed: "Confirmed", failed: "Failed" } as const;

export function ToastItem({ toast }: { toast: TxToast }) {
  const { config } = useIntegrations();
  const done = toast.phase === "confirmed" || toast.phase === "failed";
  useEffect(() => {
    if (toast.phase !== "confirmed") return;
    const t = setTimeout(() => dismissToast(toast.id), 6_000);
    return () => clearTimeout(t);
  }, [toast.phase, toast.id]);
  const Glyph = toast.phase === "confirmed" ? Check : toast.phase === "failed" ? AlertCircle : Loader;

  return (
    <li className="pointer-events-auto flex items-start gap-3 rounded-xl border border-border bg-popover p-3 text-sm shadow-sm">
      <span
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted",
          toast.phase === "confirmed" && "text-protected-ink",
          toast.phase === "failed" && "text-emergency-ink",
        )}
      >
        <Glyph aria-hidden className={cn("size-3.5", !done && "animate-spin")} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {toast.title} <span className="font-normal text-muted-foreground">· {PHASE_LABEL[toast.phase]}</span>
        </p>
        {toast.message ? <p className="mt-0.5 wrap-anywhere text-muted-foreground">{toast.message}</p> : null}
        {toast.signature ? (
          <a className="mt-1 inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline" href={explorerUrl(config, "tx", toast.signature)} target="_blank" rel="noreferrer">
            View transaction <ExternalLink aria-hidden className="size-3" />
          </a>
        ) : null}
      </div>
      {done ? (
        <button type="button" className="rounded-md p-1 text-muted-foreground hover:text-foreground" onClick={() => dismissToast(toast.id)} aria-label="Dismiss">
          <X aria-hidden className="size-3.5" />
        </button>
      ) : null}
    </li>
  );
}
