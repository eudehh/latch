import type { PublicKey, Transaction } from '@solana/web3.js';
import { isPriorityFee, withoutPriorityFees } from './priority-fee';

export function acceptWalletSignature<T extends Transaction>(reviewed: T, signed: T, guardian: PublicKey): T {
  if (!sameMessage(reviewed, signed, guardian)) throw new Error('The wallet changed the reviewed transaction. Nothing was submitted.');
  const signature = signed.signatures.find(entry => entry.publicKey.equals(guardian))?.signature;
  if (!signature || !signed.verifySignatures(false)) throw new Error('The wallet did not return a valid guardian signature.');
  for (const entry of reviewed.signatures) {
    if (!entry.signature) continue;
    const preserved = signed.signatures.find(item => item.publicKey.equals(entry.publicKey))?.signature;
    if (!preserved?.equals(entry.signature)) throw new Error('The wallet did not preserve the existing owner signature.');
  }
  return signed;
}

/** The wallet may add its own priority fee, but only when the guardian alone signs and pays. */
function sameMessage(reviewed: Transaction, signed: Transaction, guardian: PublicKey): boolean {
  if (reviewed.serializeMessage().equals(signed.serializeMessage())) return true;
  if (reviewed.signatures.some(entry => entry.signature) || !signed.feePayer?.equals(guardian)) return false;
  if (!signed.instructions.some(isPriorityFee)) return false;
  return withoutPriorityFees(reviewed).serializeMessage().equals(withoutPriorityFees(signed).serializeMessage());
}
