import { Check, ExternalLink, Loader, X, AlertCircle } from "lucide-react";
import { useEffect } from "react";

import { explorerUrl } from "@/integrations/config";
import { useIntegrations } from "@/integrations/providers";
import { dismissToast, useToasts, type TxToast } from "@/state/app-state";

import { Icon } from "@/ui";
import styles from "./Toasts.module.css";

/** Transaction feedback region. Polite live region: announced without stealing focus. */
export function Toasts() {
  const toasts = useToasts();
  return (
    <ol className={styles.region} aria-live="polite" aria-label="Transaction status">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </ol>
  );
}

function ToastItem({ toast }: { toast: TxToast }) {
  const { config } = useIntegrations();
  const done = toast.phase === "confirmed" || toast.phase === "failed";
  useEffect(() => {
    if (toast.phase !== "confirmed") return;
    const t = setTimeout(() => dismissToast(toast.id), 6_000);
    return () => clearTimeout(t);
  }, [toast.phase, toast.id]);

  const glyph = toast.phase === "confirmed" ? Check : toast.phase === "failed" ? AlertCircle : Loader;
  const phaseLabel = { signing: "Waiting for signature", confirming: "Confirming", confirmed: "Confirmed", failed: "Failed" }[toast.phase];

  return (
    <li className={[styles.toast, styles[toast.phase]].join(" ")}>
      <span className={styles.glyph}>
        <Icon as={glyph} size={16} className={done ? undefined : styles.spin} />
      </span>
      <div className={styles.text}>
        <p className={styles.title}>
          {toast.title} <span className={styles.phase}>· {phaseLabel}</span>
        </p>
        {toast.message && <p className={styles.message}>{toast.message}</p>}
        {toast.signature && (
          <a className={styles.link} href={explorerUrl(config, "tx", toast.signature)} target="_blank" rel="noreferrer">
            View transaction <Icon as={ExternalLink} size={12} />
          </a>
        )}
      </div>
      {done && (
        <button type="button" className={styles.close} onClick={() => dismissToast(toast.id)} aria-label="Dismiss">
          <Icon as={X} size={14} />
        </button>
      )}
    </li>
  );
}
