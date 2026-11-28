//! What the connected wallet may do with a vault. Mirrors the on-chain program
//! exactly (programs/veto/src/instructions) so the UI never offers an action
//! the program would reject, and always explains why one is unavailable.

import type { Address, RequestModel, VaultModel } from "@/contracts/models";

export type Role = "owner" | "guardian" | "watchtower";

export function rolesOf(wallet: Address | null, vault: VaultModel): Role[] {
  if (!wallet) return [];
  const roles: Role[] = [];
  if (vault.owner === wallet) roles.push("owner");
  if (vault.guardian === wallet) roles.push("guardian");
  if (vault.watchtower === wallet) roles.push("watchtower");
  return roles;
}

export type Capability =
  | { allowed: true; coSigner?: Role }
  | { allowed: false; reason: string };

const yes = (coSigner?: Role): Capability => (coSigner ? { allowed: true, coSigner } : { allowed: true });
const no = (reason: string): Capability => ({ allowed: false, reason });

export interface VaultCapabilities {
  deposit: Capability;
  withdrawTrusted: Capability;
  requestWithdrawal: Capability;
  freeze: Capability;
  unfreeze: Capability;
  rescue: Capability;
  /** Owner or guardian alone; only stricter values. */
  tightenPolicy: Capability;
  /** Any change incl. relaxing: owner + guardian both sign. */
  relaxPolicy: Capability;
  removeTrusted: Capability;
  addTrusted: Capability;
  authorizeWatchtower: Capability;
  revokeWatchtower: Capability;
  rotateGuardian: Capability;
}

export function vaultCapabilities(wallet: Address | null, vault: VaultModel): VaultCapabilities {
  if (!wallet) {
    const off = no("Connect a wallet first.");
    return {
      deposit: off, withdrawTrusted: off, requestWithdrawal: off, freeze: off, unfreeze: off, rescue: off,
      tightenPolicy: off, relaxPolicy: off, removeTrusted: off, addTrusted: off, authorizeWatchtower: off,
      revokeWatchtower: off, rotateGuardian: off,
    };
  }
  const r = rolesOf(wallet, vault);
  const owner = r.includes("owner");
  const guardian = r.includes("guardian");
  const watchtower = r.includes("watchtower");
  const active = vault.status === "active";
  const frozen = vault.status === "frozen";
  const ownerOrGuardian = owner || guardian;
  // Two-signature actions: the connected wallet is one side, the other role co-signs.
  const coSign = (): Capability =>
    owner ? yes("guardian") : guardian ? yes("owner") : no("Requires the owner and the guardian together.");

  return {
    deposit: yes(), // anyone may add protection
    withdrawTrusted: !owner ? no("Only the owner can withdraw.") : !active ? no("The vault is frozen.") : yes(),
    requestWithdrawal: !owner ? no("Only the owner can request a withdrawal.") : !active ? no("The vault is frozen.") : yes(),
    freeze: frozen ? no("Already frozen.") : owner || guardian || watchtower ? yes() : no("Only the owner, guardian or watchtower can freeze."),
    unfreeze: !guardian ? no("Only the guardian can unfreeze.") : !frozen ? no("The vault is not frozen.") : yes(),
    rescue: !guardian ? no("Only the guardian can rescue.") : !frozen ? no("Freeze the vault before rescuing.") : yes(),
    tightenPolicy: ownerOrGuardian ? yes() : no("Only the owner or guardian can change the policy."),
    relaxPolicy: coSign(),
    removeTrusted: ownerOrGuardian ? yes() : no("Only the owner or guardian can remove trusted addresses."),
    addTrusted: coSign(),
    authorizeWatchtower: coSign(),
    // Guardian only (program change 651d071): a stolen owner key must not switch off auto-freeze.
    revokeWatchtower: !vault.watchtower
      ? no("No watchtower is authorized.")
      : guardian ? yes() : no("Only the guardian can revoke the watchtower."),
    rotateGuardian: coSign(),
  };
}

export interface RequestCapabilities {
  approve: Capability;
  execute: Capability;
  cancel: Capability;
}

export function requestCapabilities(
  wallet: Address | null,
  vault: VaultModel,
  req: RequestModel,
  nowUnix: number,
): RequestCapabilities {
  const r = rolesOf(wallet, vault);
  const strict = vault.policy.mode === "strict";
  const active = vault.status === "active";

  const approve: Capability = !strict
    ? no("Approval is only used in strict mode.")
    : !r.includes("guardian") ? no("Only the guardian can approve.")
    : !active ? no("The vault is frozen.")
    : !req.live ? no("This request was invalidated.")
    : req.status === "approved" ? no("Already approved.")
    : yes();

  const execute: Capability = !wallet
    ? no("Connect a wallet first.")
    : !active ? no("The vault is frozen.")
    : !req.live ? no("This request was invalidated.")
    : nowUnix < req.executableAt ? no("The timelock has not elapsed.")
    : strict && req.status !== "approved" ? no("Waiting for guardian approval.")
    : yes(); // permissionless once executable

  const cancel: Capability = !wallet
    ? no("Connect a wallet first.")
    : !req.live ? yes() // anyone may clean up a dead request
    : r.length > 0 ? yes()
    : no("Only the owner, guardian or watchtower can cancel.");

  return { approve, execute, cancel };
}
