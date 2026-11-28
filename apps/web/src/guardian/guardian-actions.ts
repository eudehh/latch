import { PublicKey } from "@solana/web3.js";
import type { TransactionSigner, VaultRef, Veto } from "@veto/sdk";

import type { VaultModel } from "@/contracts/models";
import { rescueToSafeAddress } from "@/integrations/token-accounts";

export function refOf(vault: VaultModel): VaultRef {
  return {
    address: new PublicKey(vault.address),
    owner: new PublicKey(vault.owner),
    mint: new PublicKey(vault.mint),
    tokenAccount: new PublicKey(vault.tokenAccount),
  };
}

/** Everything the guardian can do to a vault, as SDK calls ready for `execute`. */
export function guardianActions(veto: Veto, vault: VaultModel) {
  const ref = refOf(vault);
  return {
    freeze: (signer: TransactionSigner) => veto.freeze(ref.address, signer),
    unfreeze: (signer: TransactionSigner, revokeWatchtower: boolean) => veto.unfreeze(ref, signer, revokeWatchtower),
    rescue: (signer: TransactionSigner) => rescueToSafeAddress(veto, ref, signer, new PublicKey(vault.policy.safeAddress)),
    approve: (signer: TransactionSigner, request: string) => veto.approveWithdrawal(ref, signer, new PublicKey(request)),
    cancel: (signer: TransactionSigner, request: string) => veto.cancelWithdrawal(ref, signer, new PublicKey(request)),
    revokeWatchtower: async (signer: TransactionSigner) =>
      veto.send([await veto.ix.revokeWatchtower(ref, signer.publicKey)], [signer]),
  };
}

/** One transaction per batch; any failed batch fails the action so nothing is silently skipped. */
export async function freezeEvery(veto: Veto, signer: TransactionSigner, vaults: readonly VaultModel[]): Promise<{ signature: string }> {
  const results = await veto.freezeAll(signer, vaults.map((v) => new PublicKey(v.address)));
  const failed = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
  if (failed) throw failed.reason;
  const first = results[0];
  if (!first || first.status !== "fulfilled") throw new Error("No vaults to freeze.");
  return first.value;
}
