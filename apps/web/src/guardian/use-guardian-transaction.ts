//! Same feedback path as the owner's `useTransaction`, but signing with the
//! guardian's local key instead of a wallet-adapter wallet.

import { useQueryClient } from "@tanstack/react-query";
import { keypairSigner } from "@veto/sdk";
import { useCallback, useState } from "react";

import { useIntegrations } from "@/integrations/providers";
import { messageFor, type TransactionSpec } from "@/queries/use-transaction";
import { pushToast, updateToast } from "@/state/app-state";

import { getGuardianKey } from "./guardian-key";

export function useGuardianTransaction() {
  const { veto } = useIntegrations();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const execute = useCallback(
    async (spec: TransactionSpec): Promise<boolean> => {
      const { keypair } = getGuardianKey();
      setBusy(true);
      const id = pushToast({ title: spec.title, phase: "signing", message: "Signing with this browser's guardian key." });
      try {
        if ((await veto.connection.getBalance(keypair.publicKey, "confirmed")) === 0) {
          throw new Error("insufficient funds: this guardian key has no SOL for network fees. Use Get devnet SOL first.");
        }
        const signer = keypairSigner(keypair);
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
    [veto, queryClient],
  );

  return { execute, busy };
}
