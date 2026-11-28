// @vitest-environment node

import { ComputeBudgetProgram, Connection, Keypair, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { createProgram, VetoInstructions, vaultRef, type Policy } from "@veto/sdk";
import { describe, expect, it } from "vitest";

import {
  buildSignLink,
  decodeTransaction,
  fromBase64Url,
  itemWeakenings,
  policyWeakenings,
  startsWithNonceAdvance,
  summarizeTransaction,
  toBase58,
  toBase64Url,
  type PolicyView,
} from "./cosign";

const program = createProgram({} as Connection);
const ix = new VetoInstructions(program);
const key = () => Keypair.generate().publicKey;

const owner = key();
const guardian = key();
const mint = key();
const safe = key();
const ref = vaultRef(owner, mint);

const policy: Policy = { safeAddress: safe, dailyLimit: 5_000_000n, delaySeconds: 3600, mode: "strict" };
const view: PolicyView = { safeAddress: safe.toBase58(), dailyLimit: 5_000_000n, delaySeconds: 3600, mode: "strict" };

function txOf(...instructions: Transaction["instructions"]): Transaction {
  const tx = new Transaction({ feePayer: owner, blockhash: "EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k", lastValidBlockHeight: 1 });
  return tx.add(...instructions);
}

describe("link codec", () => {
  it("round-trips bytes through base64url without padding or unsafe characters", () => {
    const bytes = Uint8Array.from({ length: 300 }, (_, i) => (i * 37) % 256);
    const text = toBase64Url(bytes);
    expect(text).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(fromBase64Url(text)).toEqual(bytes);
  });

  it("rejects text that is not base64url", () => {
    expect(fromBase64Url("not base64!")).toBeNull();
    expect(decodeTransaction("AAAA")).toBeNull();
    expect(decodeTransaction(null)).toBeNull();
  });

  it("carries a partially signed transaction through the link", async () => {
    const tx = txOf(await ix.createVault({ owner, guardian, mint, safeAddress: safe, dailyLimit: 1n, delaySeconds: 3600, mode: "strict" }));
    const link = buildSignLink("https://veto.test", tx.serialize({ requireAllSignatures: false, verifySignatures: false }));
    const param = new URL(link).searchParams.get("tx");
    expect(new URL(link).pathname).toBe("/guardian/sign");
    expect(decodeTransaction(param)?.instructions).toHaveLength(1);
  });

  it("encodes base58 like web3.js does", () => {
    const bytes = Keypair.generate().publicKey.toBytes();
    expect(toBase58(bytes)).toBe(new PublicKey(bytes).toBase58());
    expect(toBase58(new Uint8Array(32))).toBe(new PublicKey(new Uint8Array(32)).toBase58());
  });
});

describe("durable nonce guard", () => {
  it("flags a transaction that starts with AdvanceNonceAccount and refuses to summarize it", async () => {
    const advance = SystemProgram.nonceAdvance({ noncePubkey: key(), authorizedPubkey: owner });
    const tx = txOf(advance, await ix.freeze(ref, guardian));
    expect(startsWithNonceAdvance(tx)).toBe(true);
    expect(summarizeTransaction(tx, program)).toEqual({ ok: false, reason: "durable-nonce" });
  });

  it("accepts an ordinary transaction", async () => {
    expect(startsWithNonceAdvance(txOf(await ix.freeze(ref, guardian)))).toBe(false);
  });
});

describe("summary", () => {
  it("describes create vault in full", async () => {
    const trusted = key();
    const tx = txOf(
      await ix.createVault({ owner, guardian, mint, safeAddress: safe, dailyLimit: 7n, delaySeconds: 7200, mode: "strict", trustedAddresses: [trusted] }),
    );
    const res = summarizeTransaction(tx, program);
    if (!res.ok) throw new Error(res.reason);
    expect(res.summary.items).toEqual([
      {
        kind: "createVault",
        vault: ref.address.toBase58(),
        owner: owner.toBase58(),
        guardian: guardian.toBase58(),
        mint: mint.toBase58(),
        policy: { safeAddress: safe.toBase58(), dailyLimit: 7n, delaySeconds: 7200, mode: "strict" },
        trusted: [trusted.toBase58()],
      },
    ]);
    expect(res.summary.signers).toEqual([owner.toBase58(), guardian.toBase58()]);
    expect(res.summary.ownerSigned).toBe(false);
  });

  it("carries the current policy into an update so the change reads before/after", async () => {
    const after: Policy = { ...policy, dailyLimit: 9_000_000n, mode: "standard" };
    const tx = txOf(await ix.updatePolicy(ref, guardian, after));
    const res = summarizeTransaction(tx, program, new Map([[ref.address.toBase58(), view]]));
    if (!res.ok) throw new Error(res.reason);
    const item = res.summary.items[0];
    expect(item).toMatchObject({ kind: "updatePolicy", before: view, after: { dailyLimit: 9_000_000n, mode: "standard" } });
    expect(item && itemWeakenings(item)).toEqual(["dailyLimitRaised", "modeRelaxed"]);
  });

  it("describes trusted address, guardian rotation and watchtower changes", async () => {
    const wallet = key();
    const next = key();
    const watchtower = key();
    const res = summarizeTransaction(
      txOf(await ix.addTrustedAddress(ref, guardian, wallet), await ix.rotateGuardian(ref, guardian, next), await ix.authorizeWatchtower(ref, guardian, watchtower)),
      program,
    );
    if (!res.ok) throw new Error(res.reason);
    expect(res.summary.items.map((i) => i.kind)).toEqual(["addTrustedAddress", "rotateGuardian", "authorizeWatchtower"]);
    expect(res.summary.items.map(itemWeakenings)).toEqual([["trustedAdded"], ["guardianRotated"], []]);
  });

  it("ignores the priority fee a wallet adds, once the fee payer has signed", async () => {
    const payer = Keypair.generate();
    const fees = [ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 375_000 }), ComputeBudgetProgram.setComputeUnitLimit({ units: 200_000 })];
    const tx = new Transaction({ feePayer: payer.publicKey, blockhash: "EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k", lastValidBlockHeight: 1 });
    tx.add(...fees, await ix.freeze(ref, guardian));
    expect(summarizeTransaction(tx, program)).toEqual({ ok: false, reason: "foreign-program" });
    tx.partialSign(payer);
    const result = summarizeTransaction(tx, program);
    expect(result.ok && result.summary.items).toHaveLength(1);
  });

  it("refuses other compute budget instructions, fee-only transactions and hidden programs", async () => {
    const payer = Keypair.generate();
    const signed = async (...instructions: Transaction["instructions"]) => {
      const tx = new Transaction({ feePayer: payer.publicKey, blockhash: "EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k", lastValidBlockHeight: 1 }).add(...instructions);
      tx.partialSign(payer);
      return summarizeTransaction(tx, program);
    };
    const price = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 });
    const freeze = await ix.freeze(ref, guardian);
    expect(await signed(price)).toEqual({ ok: false, reason: "empty" });
    expect(await signed(ComputeBudgetProgram.requestHeapFrame({ bytes: 1024 }), freeze)).toEqual({ ok: false, reason: "foreign-program" });
    const advance = SystemProgram.nonceAdvance({ noncePubkey: key(), authorizedPubkey: payer.publicKey });
    expect(await signed(price, advance, freeze)).toEqual({ ok: false, reason: "foreign-program" });
  });

  it("refuses transactions that include another program", async () => {
    const tx = txOf(await ix.freeze(ref, guardian), SystemProgram.transfer({ fromPubkey: owner, toPubkey: key(), lamports: 1 }));
    expect(summarizeTransaction(tx, program)).toEqual({ ok: false, reason: "foreign-program" });
    expect(summarizeTransaction(new Transaction(), program)).toEqual({ ok: false, reason: "empty" });
  });
});

describe("policyWeakenings", () => {
  it("is empty for a stricter or equal policy", () => {
    expect(policyWeakenings(view, { ...view, dailyLimit: 1n, delaySeconds: 7200 })).toEqual([]);
    expect(policyWeakenings({ ...view, mode: "standard" }, view)).toEqual([]);
  });

  it("flags each relaxation, including a new safe address", () => {
    expect(policyWeakenings(view, { ...view, delaySeconds: 60, safeAddress: key().toBase58() })).toEqual(["delayShortened", "safeAddressChanged"]);
  });

  it("never claims safety when the current policy is unknown", () => {
    expect(policyWeakenings(null, view)).toEqual(["unknownBefore"]);
  });
});
