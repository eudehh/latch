import { ComputeBudgetProgram, Transaction, type TransactionInstruction } from '@solana/web3.js';

/** Compute unit limit (tag 2, u32) or price (tag 3, u64): no accounts, so neither can move funds. */
export function isPriorityFee(ix: TransactionInstruction): boolean {
  if (!ix.programId.equals(ComputeBudgetProgram.programId) || ix.keys.length > 0) return false;
  return (ix.data[0] === 2 && ix.data.length === 5) || (ix.data[0] === 3 && ix.data.length === 9);
}

export function withoutPriorityFees(transaction: Transaction): Transaction {
  const stripped = new Transaction({ feePayer: transaction.feePayer, recentBlockhash: transaction.recentBlockhash });
  return stripped.add(...transaction.instructions.filter(ix => !isPriorityFee(ix)));
}
