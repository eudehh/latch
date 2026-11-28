import type { Transaction } from "@solana/web3.js";
import { useMutation, useQueries, useQuery } from "@tanstack/react-query";
import { createProgram, keypairSigner, parseVetoError } from "@veto/sdk";
import { useMemo } from "react";
import { useSearchParams } from "next/navigation";

import { decodeTransaction, summarizeTransaction, type PolicyView, type SummaryResult } from "@/domain/cosign";
import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";
import { messageFor } from "@/queries/use-transaction";

import { getGuardianKey } from "../guardian-key";

const EXPIRY_POLL_MS = 5_000;

export interface GuardianSign {
  tx: Transaction | null;
  result: SummaryResult | null;
  guardian: string;
  /** False once the network no longer accepts the transaction's blockhash. */
  fresh: boolean | null;
  submit: { mutate: () => void; isPending: boolean; signature: string | null; error: string | null };
}

export function useGuardianSign(): GuardianSign {
  const { veto, reads } = useIntegrations();
  const params = useSearchParams();
  const guardian = getGuardianKey().keypair;
  const param = params.get("tx");
  const tx = useMemo(() => decodeTransaction(param), [param]);
  const program = useMemo(() => createProgram(veto.connection), [veto]);

  const firstPass = useMemo(() => (tx ? summarizeTransaction(tx, program) : null), [tx, program]);
  const policyVaults = useMemo(
    () => (firstPass?.ok ? [...new Set(firstPass.summary.items.flatMap((i) => (i.kind === "updatePolicy" || i.kind === "tightenPolicy" ? [i.vault] : [])))] : []),
    [firstPass],
  );
  const current = useQueries({
    queries: policyVaults.map((address) => ({ queryKey: qk.vault(address), queryFn: () => reads.getVault(address) })),
  });
  const currentKey = current.map((q) => q.data?.address ?? "").join("|");
  const result = useMemo(() => {
    if (!tx) return null;
    const policies = new Map<string, PolicyView>();
    current.forEach((q) => {
      const v = q.data;
      if (v) policies.set(v.address, { safeAddress: v.policy.safeAddress, dailyLimit: v.policy.dailyLimit.raw, delaySeconds: v.policy.delaySeconds, mode: v.policy.mode });
    });
    return summarizeTransaction(tx, program, policies);
    // `current` changes identity every render; its resolved addresses are the real dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tx, program, currentKey]);

  const blockhash = tx?.recentBlockhash ?? null;
  const validity = useQuery({
    queryKey: ["cosign-blockhash", blockhash],
    queryFn: async () => (await veto.connection.isBlockhashValid(blockhash!, { commitment: "confirmed" })).value,
    enabled: blockhash !== null,
    refetchInterval: EXPIRY_POLL_MS,
  });

  const mutation = useMutation({
    mutationFn: async () => {
      if (!tx) throw new Error("No transaction to sign.");
      const signed = await keypairSigner(guardian).signTransaction(tx);
      const signature = await veto.connection.sendRawTransaction(signed.serialize(), { preflightCommitment: "confirmed" });
      await veto.connection.confirmTransaction(signature, "confirmed");
      return signature;
    },
  });

  return {
    tx,
    result,
    guardian: guardian.publicKey.toBase58(),
    fresh: validity.data ?? null,
    submit: {
      mutate: () => mutation.mutate(),
      isPending: mutation.isPending,
      signature: mutation.data ?? null,
      error: mutation.error ? messageFor(parseVetoError(mutation.error) ?? mutation.error) : null,
    },
  };
}
