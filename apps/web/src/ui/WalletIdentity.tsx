import { Check, Copy } from "lucide-react";
import { useState } from "react";

import type { Address } from "@/contracts/models";
import { shortAddress } from "@/domain/amount";

import { ContourGlyph } from "./ContourGlyph";
import { Icon } from "./Icon";
import styles from "./WalletIdentity.module.css";

export interface WalletIdentityProps {
  address: Address;
  /** User label or connected-wallet name. Absent -> the short address leads. */
  name?: string | null;
  /** Wallet-provided icon (connected wallet only). Otherwise the address grows its contour. */
  iconUrl?: string;
  size?: "sm" | "md";
  copyable?: boolean;
}

export function WalletIdentity({ address, name, iconUrl, size = "md", copyable = true }: WalletIdentityProps) {
  return (
    <span className={[styles.identity, styles[size]].join(" ")}>
      <span className={styles.avatar}>
        {iconUrl ? <img src={iconUrl} alt="" width={20} height={20} /> : <ContourGlyph seed={address} size={size === "sm" ? 20 : 24} />}
      </span>
      <span className={styles.text}>
        <span className={styles.name}>{name ?? shortAddress(address)}</span>
        {name && <span className={styles.address}>{shortAddress(address)}</span>}
      </span>
      {copyable && <CopyButton value={address} label="Copy address" />}
    </span>
  );
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={styles.copy}
      aria-label={copied ? "Copied" : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1_400);
        } catch {
          /* clipboard blocked: nothing to do */
        }
      }}
    >
      <Icon as={copied ? Check : Copy} size={13} />
    </button>
  );
}
