"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import styles from "./ProofCopyButton.module.css";

export function ProofCopyButton({ text }: { text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const [copying, setCopying] = useState(false);
  const copied = status === "copied";

  async function copy() {
    setCopying(true);
    setStatus("idle");
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("error");
    } finally {
      setCopying(false);
    }
  }

  return (
    <div className={styles.control}>
      <button type="button" className={styles.button} onClick={copy} disabled={copying} aria-label={copied ? "Copied" : "Copy SDK code"}>
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? "Copied" : "Copy"}
      </button>
      <span className={styles.status} role="status" aria-live="polite">
        {copied && "Code copied to clipboard."}
        {status === "error" && "Could not copy. Select the code to copy it manually."}
      </span>
    </div>
  );
}
