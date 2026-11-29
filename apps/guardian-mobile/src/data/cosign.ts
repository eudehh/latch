import type { Connection, Transaction } from '@solana/web3.js';
import type { TransactionSigner, Veto } from '@veto/sdk';
import { inspectHandoff } from '../domain/cosign';
import { mint } from '../config';

const CONFIRMATION_TIMEOUT_MS = 60_000;
const CONFIRMATION_POLL_MS = 1_000;

export async function sendHandoff(veto: Veto, signer: TransactionSigner, transaction: Transaction): Promise<string> {
  await inspectHandoff(veto, transaction, signer.publicKey, mint);
  const blockhash = transaction.recentBlockhash;
  if (!blockhash || !(await veto.connection.isBlockhashValid(blockhash, { commitment: 'confirmed' })).value) throw new Error('The owner transaction blockhash expired.');
  const signed = await signer.signTransaction(transaction);
  if (!(await veto.connection.isBlockhashValid(blockhash, { commitment: 'confirmed' })).value) throw new Error('The owner transaction blockhash expired while signing.');
  const signature = await veto.connection.sendRawTransaction(signed.serialize(), { preflightCommitment: 'confirmed' });
  await confirmHandoff(veto.connection, signature, blockhash);
  return signature;
}

async function confirmHandoff(connection: Connection, signature: string, blockhash: string) {
  const deadline = Date.now() + CONFIRMATION_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const { value: [status] } = await connection.getSignatureStatuses([signature], { searchTransactionHistory: true });
    if (status?.err) throw new Error(`Transaction ${signature} failed: ${JSON.stringify(status.err)}`);
    if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') return;
    if (!(await connection.isBlockhashValid(blockhash, { commitment: 'confirmed' })).value) throw new Error(`Blockhash expired before confirmation. Check transaction ${signature} on devnet before retrying.`);
    await new Promise(resolve => setTimeout(resolve, CONFIRMATION_POLL_MS));
  }
  throw new Error(`Confirmation timed out. Check transaction ${signature} on devnet before retrying.`);
}
