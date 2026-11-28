//! Human copy for program errors: name the problem and the recovery.

import type { VetoErrorName } from "@veto/sdk";

const COPY: Partial<Record<VetoErrorName, string>> = {
  Unauthorized: "This wallet doesn't have permission for that action on this vault.",
  GuardianIsOwner: "The guardian must be a different wallet from the owner.",
  VaultFrozen: "The vault is frozen. The guardian can rescue funds or unfreeze it.",
  VaultNotFrozen: "Freeze the vault first.",
  InvalidDelay: "The delay must be between 1 hour and 30 days.",
  InvalidSafeAddress: "That isn't the vault's registered safe address.",
  TooManyTrustedAddresses: "A vault can have at most 10 trusted addresses. Remove one first.",
  DuplicateTrustedAddress: "That address is already trusted.",
  TrustedAddressNotFound: "That address isn't on the trusted list.",
  PolicyRelaxation: "Loosening the policy needs both the owner and the guardian to sign.",
  NoPolicyChange: "Nothing would change. Adjust a value first.",
  ZeroAmount: "Enter an amount greater than zero.",
  UntrustedDestination: "That destination isn't trusted. Request a delayed withdrawal instead.",
  MintMismatch: "The destination account holds a different token.",
  SpendingLimitExceeded: "This exceeds today's instant limit. Request a delayed withdrawal instead.",
  InsufficientAvailableBalance: "Not enough uncommitted balance. Some funds are reserved by pending requests.",
  RequestNotPending: "This request was already approved.",
  RequestStale: "This request was invalidated by a freeze or a policy change.",
  TimelockActive: "The timelock hasn't elapsed yet.",
  ApprovalRequired: "Strict mode: the guardian must approve this request first.",
  ApprovalNotRequired: "Approval only applies to strict-mode vaults.",
  DestinationMismatch: "The destination doesn't match the request.",
  OwnerCannotBeTrusted: "Your own wallet can't be a trusted destination: if it were stolen, the attacker could send funds to it instantly.",
};

export function describeVetoError(name: VetoErrorName, fallback: string): string {
  return COPY[name] ?? fallback;
}
