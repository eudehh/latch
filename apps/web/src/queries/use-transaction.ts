//! One path for every on-chain action: sign -> confirm -> feedback -> refresh.
//! Pages describe WHAT to send; this owns HOW users are kept informed.

import { useWallet } from "@solana/wallet-adapter-react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { VetoError, type TransactionSigner } from "@veto/sdk";
import { useCallback, useState } from "react";

import { describeVetoError } from "@/domain/errors";
import { walletSigner } from "@/integrations/wallet-signer";
import { pushToast, updateToast } from "@/state/app-state";

export interface TransactionSpec {
  title: string;
  /** Builds and sends with the connected wallet as signer; returns the signature. */
  run: (signer: TransactionSigner) => Promise<{ signature: string }>;
  /** Queries to refresh once confirmed. */
  invalidate?: QueryKey[];
}

export function useTransaction() {
  const wallet = useWallet();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const execute = useCallback(
    async (spec: TransactionSpec): Promise<boolean> => {
      const signer = walletSigner(wallet);
      if (!signer) {
        pushToast({ title: spec.title, phase: "failed", message: "Connect a wallet that can sign transactions." });
        return false;
      }
      setBusy(true);
      const id = pushToast({ title: spec.title, phase: "signing", message: "Approve in your wallet." });
      try {
        const { signature } = await spec.run({
          publicKey: signer.publicKey,
          signTransaction: async (tx) => {
            const signed = await signer.signTransaction(tx);
            updateToast(id, { phase: "confirming", message: "Waiting for confirmation." });
            return signed;
          },
        });
        updateToast(id, { phase: "confirmed", message: undefined, signature });
        await Promise.all((spec.invalidate ?? []).map((queryKey) => queryClient.invalidateQueries({ queryKey })));
        return true;
      } catch (err) {
        updateToast(id, { phase: "failed", message: messageFor(err) });
        return false;
      } finally {
        setBusy(false);
      }
    },
    [wallet, queryClient],
  );

  return { execute, busy };
}

export function messageFor(err: unknown): string {
  if (err instanceof VetoError) return describeVetoError(err.errorName, err.message);
  const msg = err instanceof Error ? err.message : String(err);
  if (/user rejected|rejected the request/i.test(msg)) return "You declined the request in your wallet.";
  if (/blockhash|expired/i.test(msg)) return "The transaction expired before confirming. Try again.";
  if (/insufficient (funds|lamports)/i.test(msg)) return "Not enough SOL to pay network fees.";
  return "The transaction failed. Nothing was changed; you can try again.";
}
