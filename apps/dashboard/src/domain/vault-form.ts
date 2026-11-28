import { PublicKey } from "@solana/web3.js";
import { LIMITS } from "@veto/sdk";

import type { ActivityItem, SecurityMode } from "@/contracts/models";

import { parseAmount } from "./amount";
import { checkTrustedCandidate } from "./trusted";
import { newestActivity } from "./withdrawal";

export const MAX_TOKEN_AMOUNT = (1n << 64n) - 1n;

export const VAULT_DELAYS = [
  { seconds: 3_600, label: "1 hour" },
  { seconds: 21_600, label: "6 hours" },
  { seconds: 86_400, label: "24 hours" },
  { seconds: 259_200, label: "3 days" },
  { seconds: 604_800, label: "7 days" },
  { seconds: 2_592_000, label: "30 days" },
] as const;

export interface TrustedDestinationInput {
  label: string;
  address: string;
}

export interface VaultFormInput {
  guardian: string;
  safeAddress: string;
  dailyLimit: string;
  delaySeconds: number;
  mode: SecurityMode;
  trusted: TrustedDestinationInput[];
  watchtower: boolean;
}

export interface VaultFormErrors {
  owner?: string;
  guardian?: string;
  safeAddress?: string;
  dailyLimit?: string;
  delaySeconds?: string;
  mode?: string;
  trusted?: string;
  destinations: (string | undefined)[];
}

export interface ValidatedVaultForm extends Omit<VaultFormInput, "dailyLimit"> {
  dailyLimit: bigint;
}

export type VaultFormResult =
  | { ok: true; value: ValidatedVaultForm }
  | { ok: false; errors: VaultFormErrors };

export function validateVaultForm(input: VaultFormInput, ownerInput: string, decimals: number): VaultFormResult {
  const errors: VaultFormErrors = { destinations: [] };
  const owner = normalizeKey(ownerInput);
  const guardian = normalizeKey(input.guardian);
  const safeAddress = normalizeKey(input.safeAddress);
  const dailyLimit = parsePositiveTokenAmount(input.dailyLimit, decimals);

  if (!owner) errors.owner = "Connect a wallet with a valid Solana address.";
  if (!guardian) errors.guardian = "Enter a valid Solana guardian address.";
  else if (guardian === owner) errors.guardian = "The guardian must use a different key from the owner.";
  if (!safeAddress) errors.safeAddress = "Enter a valid Solana safe address.";
  else if (safeAddress === owner) errors.safeAddress = "The safe address must be different from the owner's wallet.";
  if (dailyLimit === null) errors.dailyLimit = "Enter a positive token amount within the token precision and on-chain limit.";
  if (!Number.isInteger(input.delaySeconds) || input.delaySeconds < LIMITS.minDelaySeconds || input.delaySeconds > LIMITS.maxDelaySeconds) {
    errors.delaySeconds = "Choose a timelock between 1 hour and 30 days.";
  }
  if (input.mode !== "strict" && input.mode !== "standard") errors.mode = "Choose Strict or Standard mode.";
  if (input.trusted.length > LIMITS.maxTrustedAddresses) errors.trusted = "A vault can have at most 10 trusted destinations.";

  const trusted: TrustedDestinationInput[] = [];
  for (const [index, destination] of input.trusted.entries()) {
    const result = checkTrustedCandidate(destination.address, {
      owner: owner ?? ownerInput,
      guardian: guardian ?? input.guardian,
      trusted: trusted.map((item) => item.address),
    });
    const address = normalizeKey(destination.address);
    if (!result.ok) errors.destinations[index] = result.error;
    else if (address) trusted.push({ address, label: destination.label.trim().slice(0, 40) });
  }

  if (Object.entries(errors).some(([key, value]) => key !== "destinations" && !!value) || errors.destinations.some(Boolean)) {
    return { ok: false, errors };
  }
  if (!guardian || !safeAddress || dailyLimit === null) return { ok: false, errors };
  return { ok: true, value: { ...input, guardian, safeAddress, dailyLimit, trusted } };
}

export function parsePositiveTokenAmount(input: string, decimals: number): bigint | null {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18) return null;
  const amount = parseAmount(input, decimals);
  return amount !== null && amount > 0n && amount <= MAX_TOKEN_AMOUNT ? amount : null;
}

export function latestFreezeActor(activity: readonly ActivityItem[]): string | null {
  const latest = newestActivity(activity).find((item) => item.kind === "vaultFrozen" || item.kind === "vaultUnfrozen");
  return latest?.kind === "vaultFrozen" ? latest.actor ?? null : null;
}

export function formatVaultDelay(seconds: number): string {
  return VAULT_DELAYS.find((option) => option.seconds === seconds)?.label ?? `${seconds.toLocaleString("en-US")} seconds`;
}

function normalizeKey(value: string): string | null {
  try {
    return new PublicKey(value.trim()).toBase58();
  } catch {
    return null;
  }
}
