"use client";

import type { PublicKey, TransactionInstruction } from "@solana/web3.js";
import type { QueryKey } from "@tanstack/react-query";
import { Check, RotateCw } from "lucide-react";

import { ActionButton } from "@/components/latch/ActionButton";
import { CopyButton } from "@/components/latch/CopyButton";
import { Modal } from "@/components/latch/Modal";
import { WalletIdentity } from "@/components/latch/WalletIdentity";
import { Button } from "@/components/ui/button";
import { shortAddress } from "@/domain/amount";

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

/** Owner side of the co-sign handoff: the owner signs first, the guardian's device adds the second signature and submits. */
export function CosignDialog({ open, title, guardian, buildInstructions, invalidate, onConfirmed, onClose }: CosignDialogProps) {
  const { phase, start, reset } = useCosignSession({ open, buildInstructions, invalidate, onConfirmed });
  const secondsLeft = useSecondsLeft(phase.name === "ready" ? phase.expiresAt : null);
  const expired = phase.name === "ready" && secondsLeft === 0;
  const guardianAddress = guardian.toBase58();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={`This step needs two signatures: yours now, then the guardian's (${shortAddress(guardianAddress)}) on their device.`}
    >
      <div className="relative flex min-w-0 flex-col gap-4" aria-live="polite">
        {phase.name === "idle" || phase.name === "preparing" ? (
          <>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-foreground/90">
              <li>Sign the request with your wallet.</li>
              <li>Open the link or scan the QR code on the guardian&apos;s device.</li>
              <li>The guardian reviews it and signs. This window updates when it lands.</li>
            </ol>
            <div className="flex flex-col gap-2 rounded-lg bg-muted p-3">
              <span className="text-xs text-muted-foreground">Only this guardian can complete it</span>
              <WalletIdentity kind="guardian" address={guardianAddress} size="sm" />
            </div>
            <div className="flex justify-end [&>button]:min-h-11 [&>button]:w-full sm:[&>button]:w-auto">
              <ActionButton loading={phase.name === "preparing"} onClick={() => void start()}>
                Sign with wallet
              </ActionButton>
            </div>
          </>
        ) : null}

        {phase.name === "ready" ? (
          <>
            <QrCode value={phase.link} label="QR code that opens the guardian signing page" />
            <div className="flex min-w-0 items-center gap-2 rounded-lg bg-muted px-3 py-2 [&>button]:min-h-11 [&>button]:min-w-11">
              <input
                className="min-h-11 min-w-0 flex-1 rounded-md bg-transparent font-mono text-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                readOnly
                value={phase.link}
                aria-label="Guardian signing link"
                onFocus={(e) => e.currentTarget.select()}
              />
              <CopyButton value={phase.link} label="Copy guardian link" />
            </div>
            <p className={expired ? "text-sm text-emergency-ink" : "text-sm text-muted-foreground"} role={expired ? "alert" : undefined}>
              {expired ? "This request expired before the guardian signed. Nothing was sent." : `Waiting for the guardian. Link valid for about ${secondsLeft} s.`}
            </p>
            {expired ? (
              <div className="flex justify-end">
                <Button onClick={reset}>
                  <RotateCw aria-hidden />
                  Start over
                </Button>
              </div>
            ) : null}
          </>
        ) : null}

        {phase.name === "confirmed" ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <Check aria-hidden className="size-6 text-protected-ink" />
            <p>Both signatures are on chain.</p>
            <Button onClick={onClose}>Done</Button>
          </div>
        ) : null}

        {phase.name === "error" ? (
          <>
            <p role="alert" className="text-sm text-emergency-ink">
              {phase.message}
            </p>
            <div className="flex justify-end">
              <Button onClick={reset}>
                <RotateCw aria-hidden />
                Start over
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
