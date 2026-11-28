import { PublicKey } from "@solana/web3.js";

import type { ActivityItem, Address, RequestModel, VaultModel } from "@/contracts/models";
import { amount, formatAmount, parseAmount } from "./amount";
import { requestCapabilities, vaultCapabilities } from "./capabilities";

const TOKEN_PROGRAM = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const ASSOCIATED_TOKEN_PROGRAM = new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
const MAX_AMOUNT = (1n << 64n) - 1n;

export type WithdrawalVault = VaultModel;
export type ClosedRequestStatus = "cancelled" | "executed";
export type WithdrawalStatus = RequestModel["status"] | "executable" | "stale" | ClosedRequestStatus;

export function destinationTokenAccount(wallet: Address, mint: Address): Address {
  return PublicKey.findProgramAddressSync(
    [new PublicKey(wallet).toBuffer(), TOKEN_PROGRAM.toBuffer(), new PublicKey(mint).toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM,
  )[0].toBase58();
}

export function trustedDestinationOwner(destination: Address, vault: VaultModel): Address | null {
  return vault.trusted.find((owner) => destinationTokenAccount(owner, vault.mint) === destination) ?? null;
}

export function remainingInstantLimit(vault: WithdrawalVault, nowUnix: number): bigint {
  const reset = vault.windowStartedAt !== undefined && nowUnix - vault.windowStartedAt >= 86_400;
  const spent = reset ? 0n : vault.windowSpent.raw;
  return vault.policy.dailyLimit.raw > spent ? vault.policy.dailyLimit.raw - spent : 0n;
}

export function withdrawalPath(vault: WithdrawalVault, destination: Address, raw: bigint, nowUnix: number) {
  const remaining = remainingInstantLimit(vault, nowUnix);
  const trusted = vault.trusted.includes(destination);
  return {
    kind: trusted && raw > 0n && raw <= remaining ? "instant" as const : "delayed" as const,
    remaining,
    trusted,
    delaySeconds: vault.policy.delaySeconds,
    approvalRequired: vault.policy.mode === "strict",
  };
}

export function validateWithdrawal(vault: VaultModel, wallet: Address | null, destination: string, input: string) {
  const capability = vaultCapabilities(wallet, vault).requestWithdrawal;
  if (!capability.allowed) return { error: capability.reason };
  let address: Address;
  try {
    address = new PublicKey(destination.trim()).toBase58();
  } catch {
    return { error: "Enter a valid Solana destination wallet address." };
  }
  const raw = parseAmount(input, vault.policy.dailyLimit.decimals);
  if (raw === null || raw <= 0n) return { error: "Enter a positive amount within the token's decimal precision." };
  if (raw > MAX_AMOUNT) return { error: "This amount exceeds the program's maximum token amount." };
  if (!vault.balance) return { error: "The vault balance is unavailable. Refresh before withdrawing." };
  const available = vault.balance.raw > vault.outstanding.raw ? vault.balance.raw - vault.outstanding.raw : 0n;
  if (raw > available) return { error: `Only ${formatAmount(amount(available, vault.balance))} is available after reserved requests.` };
  return { address, raw };
}

export function withdrawalRequestStatus(request: RequestModel, vault: VaultModel, nowUnix: number): WithdrawalStatus {
  if (!request.live) return "stale";
  if (vault.status === "active" && nowUnix >= request.executableAt &&
    (vault.policy.mode === "standard" || request.status === "approved")) return "executable";
  return request.status;
}

export function withdrawalRequestActions(wallet: Address | null, vault: VaultModel, request: RequestModel, nowUnix: number) {
  const capabilities = requestCapabilities(wallet, vault, request, nowUnix);
  return {
    execute: capabilities.execute,
    cancel: wallet === vault.owner ? capabilities.cancel : { allowed: false as const, reason: "Only the owner can cancel here. Guardians use their guardian device." },
  };
}

export function relativeEventTime(at: number | null, nowUnix: number): string {
  if (at === null) return "Time unavailable";
  const seconds = Math.max(0, Math.floor(nowUnix - at));
  if (seconds < 60) return "just now";
  if (seconds < 3_600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3_600)}h ago`;
  return `${Math.floor(seconds / 86_400)}d ago`;
}

export function activityLine(event: ActivityItem): string {
  const value = event.amount ? formatAmount(event.amount) : "Tokens";
  const lines: Record<ActivityItem["kind"], string> = {
    vaultCreated: "Vault created.",
    deposited: `${value} deposited into the vault.`,
    trustedWithdrawal: `${value} withdrawn instantly to a trusted destination.`,
    withdrawalRequested: `Delayed withdrawal requested for ${value}. No tokens moved.`,
    withdrawalApproved: "Guardian approved a withdrawal request.",
    withdrawalExecuted: `Delayed withdrawal executed for ${value}.`,
    withdrawalCanceled: "Withdrawal request cancelled. No tokens moved.",
    vaultFrozen: "Vault frozen. Withdrawals are paused.",
    vaultUnfrozen: "Vault unfrozen.",
    rescued: `${value} rescued to the registered safe address.`,
    policyChanged: "Vault policy or trusted destinations changed.",
    watchtowerChanged: "Watchtower authorization changed.",
  };
  return lines[event.kind];
}

export function newestActivity(events: readonly ActivityItem[]): ActivityItem[] {
  return [...events].sort((a, b) => b.slot - a.slot ||
    (a.signature === b.signature ? eventIndex(b.id) - eventIndex(a.id) : 0));
}

function eventIndex(id: string): number {
  const index = Number(id.slice(id.lastIndexOf(":") + 1));
  return Number.isFinite(index) ? index : 0;
}
