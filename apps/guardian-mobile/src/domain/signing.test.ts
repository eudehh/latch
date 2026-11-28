import { ComputeBudgetProgram, Keypair, SystemProgram, Transaction } from '@solana/web3.js';
import { describe, expect, it } from 'vitest';
import { acceptWalletSignature } from './signing';

function transfer() {
  const signer = Keypair.generate();
  const transaction = new Transaction({ feePayer: signer.publicKey, recentBlockhash: Keypair.generate().publicKey.toBase58() })
    .add(SystemProgram.transfer({ fromPubkey: signer.publicKey, toPubkey: Keypair.generate().publicKey, lamports: 1 }));
  return { signer, transaction };
}

describe('MWA signature boundary', () => {
  it('accepts a wallet signature over the exact reviewed transaction', () => {
    const { signer, transaction } = transfer();
    const signed = Transaction.from(transaction.serialize({ requireAllSignatures: false }));
    signed.partialSign(signer);
    expect(acceptWalletSignature(transaction, signed, signer.publicKey).verifySignatures()).toBe(true);
  });
  it('rejects a changed transaction and missing wallet signatures', () => {
    const { signer, transaction } = transfer();
    const changed = Transaction.from(transaction.serialize({ requireAllSignatures: false }));
    changed.recentBlockhash = Keypair.generate().publicKey.toBase58();
    changed.partialSign(signer);
    expect(() => acceptWalletSignature(transaction, changed, signer.publicKey)).toThrow(/changed/i);
    expect(() => acceptWalletSignature(transaction, transaction, signer.publicKey)).toThrow(/signature/i);
  });
  it('preserves the existing owner signature when adding a guardian signature', () => {
    const owner = Keypair.generate();
    const guardian = Keypair.generate();
    const transaction = new Transaction({ feePayer: owner.publicKey, recentBlockhash: Keypair.generate().publicKey.toBase58() })
      .add(SystemProgram.transfer({ fromPubkey: guardian.publicKey, toPubkey: owner.publicKey, lamports: 1 }));
    transaction.partialSign(owner);
    const signed = Transaction.from(transaction.serialize({ requireAllSignatures: false }));
    signed.partialSign(guardian);
    const result = acceptWalletSignature(transaction, signed, guardian.publicKey);
    expect(result.signatures.find(entry => entry.publicKey.equals(owner.publicKey))?.signature)
      .toEqual(transaction.signatures.find(entry => entry.publicKey.equals(owner.publicKey))?.signature);
    expect(result.verifySignatures()).toBe(true);
  });
  it('accepts a wallet priority fee on a guardian-only transaction, and nothing else', () => {
    const { signer, transaction } = transfer();
    const funded = Transaction.from(transaction.serialize({ requireAllSignatures: false }));
    funded.instructions.unshift(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1_000 }));
    funded.sign(signer);
    expect(acceptWalletSignature(transaction, Transaction.from(funded.serialize()), signer.publicKey).verifySignatures()).toBe(true);
    const drained = Transaction.from(transaction.serialize({ requireAllSignatures: false }));
    drained.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_000 }), SystemProgram.transfer({ fromPubkey: signer.publicKey, toPubkey: Keypair.generate().publicKey, lamports: 5 }));
    drained.sign(signer);
    expect(() => acceptWalletSignature(transaction, drained, signer.publicKey)).toThrow(/changed/i);
  });
  it('never lets the guardian wallet add a fee the owner did not sign', () => {
    const owner = Keypair.generate();
    const guardian = Keypair.generate();
    const transaction = new Transaction({ feePayer: owner.publicKey, recentBlockhash: Keypair.generate().publicKey.toBase58() })
      .add(SystemProgram.transfer({ fromPubkey: guardian.publicKey, toPubkey: owner.publicKey, lamports: 1 }));
    transaction.partialSign(owner);
    const changed = Transaction.from(transaction.serialize({ requireAllSignatures: false }));
    changed.instructions.unshift(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1_000 }));
    changed.partialSign(guardian);
    expect(() => acceptWalletSignature(transaction, changed, guardian.publicKey)).toThrow(/changed/i);
  });
});
