//! Pure parts of the owner -> guardian co-sign handoff: the link codec, the
//! durable-nonce guard and the human-readable summary of what the guardian is
//! about to sign. Decoding uses the program's own IDL coder, never ad-hoc parsing.

import { Buffer } from "buffer";

import { ComputeBudgetProgram, PublicKey, SystemInstruction, SystemProgram, Transaction, type TransactionInstruction } from "@solana/web3.js";
import { VETO_PROGRAM_ID, type VetoProgram } from "@veto/sdk";

export const SIGN_PATH = "/guardian/sign";


export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  try {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(text.length / 4) * 4, "="));
    return Uint8Array.from(binary, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

export function buildSignLink(origin: string, serializedTx: Uint8Array): string {
  return `${origin}${SIGN_PATH}?tx=${toBase64Url(serializedTx)}`;
}

/** Null when the payload is not a parseable transaction. */
export function decodeTransaction(param: string | null): Transaction | null {
  const bytes = param ? fromBase64Url(param) : null;
  if (!bytes) return null;
  try {
    return Transaction.from(bytes);
  } catch {
    return null;
  }
}

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/** Base58 for transaction signatures (web3.js does not export an encoder). */
export function toBase58(bytes: Uint8Array): string {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let out = "";
  while (n > 0n) {
    out = BASE58[Number(n % 58n)] + out;
    n /= 58n;
  }
  return "1".repeat(zeros) + out;
}


/** Durable-nonce transactions never expire, so a leaked link could be replayed later. */
export function startsWithNonceAdvance(tx: Transaction): boolean {
  const first = tx.instructions[0];
  if (!first || !first.programId.equals(SystemProgram.programId)) return false;
  try {
    return SystemInstruction.decodeInstructionType(first) === "AdvanceNonceAccount";
  } catch {
    return false;
  }
}


export type SecurityMode = "standard" | "strict";

export interface PolicyView {
  safeAddress: string;
  dailyLimit: bigint;
  delaySeconds: number;
  mode: SecurityMode;
}

export type InstructionSummary =
  | {
      kind: "createVault";
      vault: string;
      owner: string;
      guardian: string;
      mint: string;
      policy: PolicyView;
      trusted: string[];
    }
  | {
      kind: "updatePolicy" | "tightenPolicy";
      vault: string;
      /** Current on-chain policy, when the caller could read it. */
      before: PolicyView | null;
      after: PolicyView;
    }
  | { kind: "addTrustedAddress"; vault: string; wallet: string }
  | { kind: "removeTrustedAddress"; vault: string; wallet: string }
  | { kind: "rotateGuardian"; vault: string; newGuardian: string }
  | { kind: "authorizeWatchtower"; vault: string; watchtower: string }
  | { kind: "other"; name: string; vault: string | null };

export interface TransactionSummary {
  items: InstructionSummary[];
  /** Every key that must sign, fee payer first. */
  signers: string[];
  feePayer: string | null;
  ownerSigned: boolean;
}

export type SummaryResult =
  | { ok: true; summary: TransactionSummary }
  | { ok: false; reason: "empty" | "foreign-program" | "durable-nonce" | "undecodable" };

const norm = (s: string) => s.replace(/_/g, "").toLowerCase();

function field(obj: unknown, name: string): unknown {
  if (!obj || typeof obj !== "object") return undefined;
  const hit = Object.entries(obj).find(([k]) => norm(k) === norm(name));
  return hit?.[1];
}

function big(v: unknown): bigint {
  return BigInt(String((v as { toString(): string }).toString()));
}

function policyFrom(raw: unknown): PolicyView {
  const mode = field(raw, "mode");
  return {
    safeAddress: String(field(raw, "safeAddress")),
    dailyLimit: big(field(raw, "dailyLimit")),
    delaySeconds: Number(big(field(raw, "delaySeconds"))),
    mode: mode && typeof mode === "object" && "strict" in mode ? "strict" : "standard",
  };
}

/**
 * Decodes every instruction. Refuses anything that is not a Veto instruction,
 * and anything that starts with `AdvanceNonceAccount`. The one exception is the
 * priority fee wallets such as Phantom add, and only when its payer already signed.
 */
export function summarizeTransaction(
  tx: Transaction,
  program: VetoProgram,
  currentPolicies: ReadonlyMap<string, PolicyView> = new Map(),
): SummaryResult {
  if (tx.instructions.length === 0) return { ok: false, reason: "empty" };
  if (startsWithNonceAdvance(tx)) return { ok: false, reason: "durable-nonce" };
  const payerSigned = !!tx.signatures[0]?.signature;
  const instructions = tx.instructions.filter((ix) => !(payerSigned && isPriorityFee(ix)));
  if (instructions.length === 0) return { ok: false, reason: "empty" };
  if (instructions.some((ix) => !ix.programId.equals(VETO_PROGRAM_ID))) return { ok: false, reason: "foreign-program" };

  const items: InstructionSummary[] = [];
  for (const ix of instructions) {
    const item = summarizeInstruction(ix, program, currentPolicies);
    if (!item) return { ok: false, reason: "undecodable" };
    items.push(item);
  }

  const signers = [...new Set(instructions.flatMap((ix) => ix.keys.filter((k) => k.isSigner).map((k) => k.pubkey.toBase58())))];
  const feePayer = tx.feePayer?.toBase58() ?? tx.signatures[0]?.publicKey.toBase58() ?? null;
  const ownerSig = tx.signatures[0];
  return {
    ok: true,
    summary: {
      items,
      signers: feePayer ? [feePayer, ...signers.filter((s) => s !== feePayer)] : signers,
      feePayer,
      ownerSigned: !!ownerSig?.signature,
    },
  };
}

/** Compute unit limit (tag 2, u32) or price (tag 3, u64): no accounts, so neither can touch funds. */
function isPriorityFee(ix: TransactionInstruction): boolean {
  if (!ix.programId.equals(ComputeBudgetProgram.programId) || ix.keys.length > 0) return false;
  return (ix.data[0] === 2 && ix.data.length === 5) || (ix.data[0] === 3 && ix.data.length === 9);
}

interface InstructionDecoder {
  decode(data: Buffer): { name: string; data: unknown } | null;
}

function summarizeInstruction(
  ix: TransactionInstruction,
  program: VetoProgram,
  currentPolicies: ReadonlyMap<string, PolicyView>,
): InstructionSummary | null {
  // The public `InstructionCoder` type omits `decode`, but the Borsh coder behind it has it.
  const coder = program.coder.instruction as unknown as InstructionDecoder;
  const decoded = coder.decode(Buffer.from(ix.data));
  if (!decoded) return null;
  const name = norm(decoded.name);
  const spec = program.idl.instructions.find((i) => norm(i.name) === name);
  if (!spec) return null;

  const accountKey = (accountName: string): string | null => {
    const index = spec.accounts.findIndex((a) => norm(a.name) === norm(accountName));
    return ix.keys[index]?.pubkey.toBase58() ?? null;
  };
  const vault = accountKey("vault");
  const data = decoded.data;

  switch (name) {
    case "createvault": {
      const args = field(data, "args");
      const owner = accountKey("owner");
      const guardian = accountKey("guardian");
      const mint = accountKey("mint");
      if (!vault || !owner || !guardian || !mint) return null;
      const trusted = field(args, "trusted");
      return {
        kind: "createVault",
        vault,
        owner,
        guardian,
        mint,
        policy: policyFrom(field(args, "policy")),
        trusted: Array.isArray(trusted) ? trusted.map((k: PublicKey) => k.toBase58()) : [],
      };
    }
    case "updatepolicy":
    case "tightenpolicy":
      if (!vault) return null;
      return {
        kind: name === "updatepolicy" ? "updatePolicy" : "tightenPolicy",
        vault,
        before: currentPolicies.get(vault) ?? null,
        after: policyFrom(field(data, "newPolicy")),
      };
    case "addtrustedaddress":
    case "removetrustedaddress": {
      const wallet = field(data, "wallet");
      if (!vault || !(wallet instanceof PublicKey)) return null;
      return { kind: name === "addtrustedaddress" ? "addTrustedAddress" : "removeTrustedAddress", vault, wallet: wallet.toBase58() };
    }
    case "rotateguardian": {
      const newGuardian = accountKey("newGuardian");
      return vault && newGuardian ? { kind: "rotateGuardian", vault, newGuardian } : null;
    }
    case "authorizewatchtower": {
      const watchtower = field(data, "watchtower");
      return vault && watchtower instanceof PublicKey ? { kind: "authorizeWatchtower", vault, watchtower: watchtower.toBase58() } : null;
    }
    default:
      return { kind: "other", name: decoded.name, vault };
  }
}


export type Weakening =
  | "dailyLimitRaised"
  | "delayShortened"
  | "modeRelaxed"
  | "safeAddressChanged"
  | "trustedAdded"
  | "guardianRotated"
  | "unknownBefore";

/** Reasons a policy change weakens protection. `unknownBefore` when the current policy could not be read. */
export function policyWeakenings(before: PolicyView | null, after: PolicyView): Weakening[] {
  if (!before) return ["unknownBefore"];
  const out: Weakening[] = [];
  if (after.dailyLimit > before.dailyLimit) out.push("dailyLimitRaised");
  if (after.delaySeconds < before.delaySeconds) out.push("delayShortened");
  if (before.mode === "strict" && after.mode === "standard") out.push("modeRelaxed");
  if (after.safeAddress !== before.safeAddress) out.push("safeAddressChanged");
  return out;
}

export const WEAKENING_COPY: Record<Weakening, string> = {
  dailyLimitRaised: "Raises the daily limit for instant withdrawals.",
  delayShortened: "Shortens the timelock, leaving less time to react.",
  modeRelaxed: "Switches from strict to standard: withdrawals would no longer need your approval.",
  safeAddressChanged: "Changes where rescued funds are sent.",
  trustedAdded: "Lets this address receive instant withdrawals.",
  guardianRotated: "Hands the guardian role to another key.",
  unknownBefore: "The current policy could not be read, so this change cannot be compared. Review every value.",
};

/** Weakenings for one item. Empty means it only tightens or leaves protection unchanged. */
export function itemWeakenings(item: InstructionSummary): Weakening[] {
  switch (item.kind) {
    case "updatePolicy":
      return policyWeakenings(item.before, item.after);
    case "addTrustedAddress":
      return ["trustedAdded"];
    case "rotateGuardian":
      return ["guardianRotated"];
    default:
      return [];
  }
}
