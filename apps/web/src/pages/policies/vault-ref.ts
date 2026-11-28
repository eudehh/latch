import { PublicKey } from "@solana/web3.js";
import type { Policy, VaultRef } from "@veto/sdk";

import type { PolicyModel, VaultModel } from "@/contracts/models";

export function toVaultRef(vault: VaultModel): VaultRef {
  return {
    address: new PublicKey(vault.address),
    owner: new PublicKey(vault.owner),
    mint: new PublicKey(vault.mint),
    tokenAccount: new PublicKey(vault.tokenAccount),
  };
}

export function toSdkPolicy(policy: Omit<PolicyModel, "dailyLimit"> & { dailyLimit: bigint }): Policy {
  return {
    safeAddress: new PublicKey(policy.safeAddress),
    dailyLimit: policy.dailyLimit,
    delaySeconds: policy.delaySeconds,
    mode: policy.mode,
  };
}
