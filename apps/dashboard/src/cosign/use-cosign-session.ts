import { useWallet } from "@solana/wallet-adapter-react";
import { Transaction, type PublicKey, type TransactionInstruction } from "@solana/web3.js";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import { buildSignLink, toBase58 } from "@/domain/cosign";
import { useIntegrations } from "@/integrations/providers";
import { messageFor } from "@/queries/use-transaction";
import { walletSigner } from "@/integrations/wallet-signer";

const STATUS_POLL_MS = 2_000;
const EXPIRY_POLL_MS = 4_000;
/** Solana produces roughly 2.5 blocks per second. */
const MS_PER_BLOCK = 400;
/** `getLatestBlockhash` grants 150 blocks of validity. */
const FRESH_BLOCKS = 150;

export type CosignPhase =
  | { name: "idle" }
  | { name: "preparing" }
  | { name: "ready"; link: string; signature: string; lastValidBlockHeight: number; expiresAt: number }
  | { name: "confirmed"; signature: string }
  | { name: "error"; message: string };

export interface CosignSessionInput {
  open: boolean;
  buildInstructions: (owner: PublicKey) => Promise<TransactionInstruction[]>;
  invalidate?: QueryKey[];
  onConfirmed: (signature: string) => void;
}

export function useCosignSession({ open, buildInstructions, invalidate, onConfirmed }: CosignSessionInput) {
  const wallet = useWallet();
  const { veto } = useIntegrations();
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<CosignPhase>({ name: "idle" });
  const latest = useRef({ onConfirmed, invalidate });
  useEffect(() => {
    latest.current = { onConfirmed, invalidate };
  });
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setPhase({ name: "idle" });
  }

  const reset = useCallback(() => setPhase({ name: "idle" }), []);

  const start = useCallback(async () => {
    const signer = walletSigner(wallet);
    if (!signer) {
      setPhase({ name: "error", message: "Connect a wallet that can sign transactions." });
      return;
    }
    setPhase({ name: "preparing" });
    try {
      const instructions = await buildInstructions(signer.publicKey);
      const { blockhash, lastValidBlockHeight } = await veto.connection.getLatestBlockhash("confirmed");
      const unsigned = new Transaction({ feePayer: signer.publicKey, blockhash, lastValidBlockHeight }).add(...instructions);
      const signed = await signer.signTransaction(unsigned);
      const ownerSignature = signed.signatures.find((s) => s.publicKey.equals(signer.publicKey))?.signature;
      if (!ownerSignature) throw new Error("The wallet did not return a signature.");
      const link = buildSignLink(window.location.origin, signed.serialize({ requireAllSignatures: false, verifySignatures: false }));
      setPhase({
        name: "ready",
        link,
        signature: toBase58(ownerSignature),
        lastValidBlockHeight,
        expiresAt: Date.now() + FRESH_BLOCKS * MS_PER_BLOCK,
      });
    } catch (err) {
      setPhase({ name: "error", message: messageFor(err) });
    }
  }, [wallet, veto, buildInstructions]);

  const readySignature = phase.name === "ready" ? phase.signature : null;
  const lastValid = phase.name === "ready" ? phase.lastValidBlockHeight : 0;

  useEffect(() => {
    if (!readySignature) return;
    let stopped = false;
    const poll = async () => {
      try {
        const { value } = await veto.connection.getSignatureStatuses([readySignature]);
        const status = value[0];
        if (stopped || !status) return;
        if (status.err) {
          setPhase({ name: "error", message: "The transaction failed on chain. Nothing was changed; you can start over." });
        } else if (status.confirmationStatus === "confirmed" || status.confirmationStatus === "finalized") {
          setPhase({ name: "confirmed", signature: readySignature });
          await Promise.all((latest.current.invalidate ?? []).map((queryKey) => queryClient.invalidateQueries({ queryKey })));
          latest.current.onConfirmed(readySignature);
        }
      } catch {
        /* transient RPC error: the next tick retries */
      }
    };
    const id = setInterval(() => void poll(), STATUS_POLL_MS);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [readySignature, veto, queryClient]);

  useEffect(() => {
    if (!readySignature) return;
    let stopped = false;
    const id = setInterval(async () => {
      try {
        const height = await veto.connection.getBlockHeight("confirmed");
        if (stopped) return;
        const expiresAt = Date.now() + Math.max(0, lastValid - height) * MS_PER_BLOCK;
        setPhase((p) => (p.name === "ready" && p.signature === readySignature ? { ...p, expiresAt } : p));
      } catch {
        /* keep the local estimate */
      }
    }, EXPIRY_POLL_MS);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [readySignature, lastValid, veto]);

  return { phase, start, reset };
}

export function useSecondsLeft(expiresAt: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (expiresAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(id);
  }, [expiresAt]);
  return expiresAt === null ? null : Math.max(0, Math.ceil((expiresAt - now) / 1_000));
}
