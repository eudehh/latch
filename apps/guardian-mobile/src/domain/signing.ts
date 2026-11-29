import type { PublicKey, Transaction } from '@solana/web3.js';

export function acceptWalletSignature<T extends Transaction>(reviewed: T, signed: T, guardian: PublicKey): T {
  if (!reviewed.serializeMessage().equals(signed.serializeMessage())) throw new Error('The wallet changed the reviewed transaction. Nothing was submitted.');
  const signature = signed.signatures.find(entry => entry.publicKey.equals(guardian))?.signature;
  if (!signature || !signed.verifySignatures(false)) throw new Error('The wallet did not return a valid guardian signature.');
  for (const entry of reviewed.signatures) {
    if (!entry.signature) continue;
    const preserved = signed.signatures.find(item => item.publicKey.equals(entry.publicKey))?.signature;
    if (!preserved?.equals(entry.signature)) throw new Error('The wallet did not preserve the existing owner signature.');
  }
  return signed;
}
