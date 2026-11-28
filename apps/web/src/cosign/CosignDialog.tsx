import type { PublicKey, TransactionInstruction } from "@solana/web3.js";
import type { QueryKey } from "@tanstack/react-query";
import { Check, RotateCw } from "lucide-react";

import { shortAddress } from "@/domain/amount";
import { Button, CopyButton, Dialog, Icon, WalletIdentity } from "@/ui";

import styles from "./CosignDialog.module.css";
import { QrCode } from "./QrCode";
import { useCosignSession, useSecondsLeft } from "./use-cosign-session";

export interface CosignDialogProps {
  open: boolean;
  title: string;
  guardian: PublicKey;
  buildInstructions: (owner: PublicKey) => Promise<TransactionInstruction[]>;
  invalidate?: QueryKey[];
  onConfirmed: (signature: string) => void;
  onClose: () => void;
}

/**
 * Owner side of the co-sign handoff. The owner signs first; the guardian's
 * device opens the link, reviews, adds the second signature and submits.
 */
export function CosignDialog({ open, title, guardian, buildInstructions, invalidate, onConfirmed, onClose }: CosignDialogProps) {
  const { phase, start, reset } = useCosignSession({ open, buildInstructions, invalidate, onConfirmed });
  const secondsLeft = useSecondsLeft(phase.name === "ready" ? phase.expiresAt : null);
  const expired = phase.name === "ready" && secondsLeft === 0;
  const guardianAddress = guardian.toBase58();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={`This step needs two signatures: yours now, then the guardian's (${shortAddress(guardianAddress)}) on their device.`}
    >
      <div className={styles.body} aria-live="polite">
        {(phase.name === "idle" || phase.name === "preparing") && (
          <>
            <ol className={styles.steps}>
              <li>Sign the request with your wallet.</li>
              <li>Open the link or scan the QR code on the guardian's device.</li>
              <li>The guardian reviews it and signs. This window updates when it lands.</li>
            </ol>
            <div className={styles.who}>
              <span className={styles.label}>Only this guardian can complete it</span>
              <WalletIdentity address={guardianAddress} size="sm" />
            </div>
            <div className={styles.actions}>
              <Button variant="primary" loading={phase.name === "preparing"} onClick={() => void start()}>
                Sign with wallet
              </Button>
            </div>
          </>
        )}

        {phase.name === "ready" && (
          <>
            <QrCode value={phase.link} label="QR code that opens the guardian signing page" />
            <div className={styles.linkRow}>
              <input className={styles.link} readOnly value={phase.link} aria-label="Guardian signing link" onFocus={(e) => e.currentTarget.select()} />
              <CopyButton value={phase.link} label="Copy guardian link" />
            </div>
            <p className={expired ? styles.expired : styles.timer} role={expired ? "alert" : undefined}>
              {expired
                ? "This request expired before the guardian signed. Nothing was sent."
                : `Waiting for the guardian. Link valid for about ${secondsLeft} s.`}
            </p>
            {expired && (
              <div className={styles.actions}>
                <Button variant="primary" icon={<Icon as={RotateCw} size={16} />} onClick={reset}>
                  Start over
                </Button>
              </div>
            )}
          </>
        )}

        {phase.name === "confirmed" && (
          <div className={styles.done}>
            <Icon as={Check} size={22} />
            <p>Both signatures are on chain.</p>
            <Button variant="primary" onClick={onClose}>
              Done
            </Button>
          </div>
        )}

        {phase.name === "error" && (
          <>
            <p role="alert" className={styles.expired}>
              {phase.message}
            </p>
            <div className={styles.actions}>
              <Button variant="primary" icon={<Icon as={RotateCw} size={16} />} onClick={reset}>
                Start over
              </Button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
