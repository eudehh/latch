import { Buffer } from 'buffer';
import { ComputeBudgetProgram, Connection, Keypair, SystemProgram, Transaction } from '@solana/web3.js';
import { Veto } from '@veto/sdk';
import { describe, expect, it } from 'vitest';
import { decodeHandoff, inspectHandoff } from './cosign';

const veto = new Veto(new Connection('http://127.0.0.1:8899'));
const owner = Keypair.generate();
const guardian = Keypair.generate();
const mint = Keypair.generate().publicKey;
const safe = Keypair.generate().publicKey;
const blockhash = Keypair.generate().publicKey.toBase58();

async function creation() {
  const ix = await veto.ix.createVault({ owner: owner.publicKey, guardian: guardian.publicKey, mint, safeAddress: safe, dailyLimit: 100_000_000n, delaySeconds: 3600, mode: 'strict' });
  const transaction = new Transaction({ feePayer: owner.publicKey, recentBlockhash: blockhash }).add(ix);
  transaction.partialSign(owner);
  return transaction;
}

describe('Native guardian co-sign handoff', () => {
  it('reviews a real SDK create-vault instruction and preserves the owner signature', async () => {
    const tx = await creation();
    const wire = Buffer.from(tx.serialize({ requireAllSignatures: false })).toString('base64url');
    const parsed = decodeHandoff(`https://veto.example/guardian/sign?tx=${wire}`);
    const before = parsed.serializeMessage();
    const summary = await inspectHandoff(veto, parsed, guardian.publicKey, mint);
    expect(summary.title).toBe('Create protected vault');
    expect(summary.facts).toContain(`Safe wallet: ${safe.toBase58()}`);
    expect(parsed.serializeMessage()).toEqual(before);
    expect(parsed.verifySignatures(false)).toBe(true);
  });
  it('rejects invalid payloads and unrelated transfers before opening the wallet', async () => {
    expect(() => decodeHandoff('this is not a transaction')).toThrow();
    const tx = await creation();
    tx.add(SystemProgram.transfer({ fromPubkey: owner.publicKey, toPubkey: guardian.publicKey, lamports: 1 }));
    tx.partialSign(owner);
    await expect(inspectHandoff(veto, tx, guardian.publicKey, mint)).rejects.toThrow(/single Latch instruction/i);
  });
  it('rejects the wrong guardian and missing owner authorization', async () => {
    const tx = await creation();
    await expect(inspectHandoff(veto, tx, Keypair.generate().publicKey, mint)).rejects.toThrow(/guardian/i);
    tx.signatures = tx.signatures.map(entry => ({ ...entry, signature: null }));
    await expect(inspectHandoff(veto, tx, guardian.publicKey, mint)).rejects.toThrow(/owner signature/i);
  });
  it('rejects durable nonce instructions, tampered messages and unsupported mints', async () => {
    const tx = await creation();
    tx.instructions.unshift(SystemProgram.nonceAdvance({ noncePubkey: safe, authorizedPubkey: owner.publicKey }));
    tx.partialSign(owner);
    await expect(inspectHandoff(veto, tx, guardian.publicKey, mint)).rejects.toThrow(/single Latch instruction/i);
    const tampered = await creation();
    tampered.recentBlockhash = Keypair.generate().publicKey.toBase58();
    await expect(inspectHandoff(veto, tampered, guardian.publicKey, mint)).rejects.toThrow(/owner signature/i);
    await expect(inspectHandoff(veto, await creation(), guardian.publicKey, safe)).rejects.toThrow(/configured devnet mint/i);
  });
  it('accepts the priority fee an owner wallet adds, but not other compute budget instructions', async () => {
    const tx = await creation();
    tx.instructions.unshift(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1_000 }), ComputeBudgetProgram.setComputeUnitLimit({ units: 200_000 }));
    tx.partialSign(owner);
    expect((await inspectHandoff(veto, tx, guardian.publicKey, mint)).title).toBe('Create protected vault');
    tx.instructions.unshift(ComputeBudgetProgram.requestHeapFrame({ bytes: 64 * 1024 }));
    tx.partialSign(owner);
    await expect(inspectHandoff(veto, tx, guardian.publicKey, mint)).rejects.toThrow(/single Latch instruction/i);
  });
});
