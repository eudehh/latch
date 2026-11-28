import { Buffer } from 'buffer';
import { PublicKey, Transaction, type TransactionInstruction } from '@solana/web3.js';
import { createProgram, VETO_PROGRAM_ID, type Policy, type Veto } from '@veto/sdk';
import { isPriorityFee } from './priority-fee';

const MAX_TRANSACTION_BYTES = 1232;
export interface HandoffSummary { title: string; facts: string[]; warnings: string[] }
interface Decoder { decode(data: Buffer): { name: string; data: unknown } | null }
const normalize = (value: string) => value.replace(/_/g, '').toLowerCase();

export function decodeHandoff(input: string): Transaction {
  const value = input.trim();
  const payload = value.includes('?') ? new URL(value).searchParams.get('tx') : value;
  if (!payload || !/^[A-Za-z0-9_-]+$/.test(payload)) throw new Error('Paste a valid guardian sign link or base64url transaction.');
  const bytes = Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  if (bytes.length > MAX_TRANSACTION_BYTES) throw new Error('Transaction exceeds the Solana packet size.');
  return Transaction.from(bytes);
}
function field(value: unknown, name: string): unknown {
  if (!value || typeof value !== 'object') throw new Error(`Missing ${name}.`);
  const entry = Object.entries(value).find(([key]) => normalize(key) === normalize(name));
  if (!entry) throw new Error(`Missing ${name}.`);
  return entry[1];
}
function key(value: unknown): PublicKey {
  if (!(value instanceof PublicKey)) throw new Error('Invalid public key in the handoff.');
  return value;
}
function integer(value: unknown): bigint {
  if (!value || typeof value !== 'object' || !('toString' in value)) throw new Error('Invalid policy amount.');
  const text = String(value);
  if (!/^\d+$/.test(text)) throw new Error('Invalid policy amount.');
  return BigInt(text);
}
function policy(value: unknown): Policy {
  const mode = field(value, 'mode');
  if (!mode || typeof mode !== 'object' || (!('strict' in mode) && !('standard' in mode))) throw new Error('Invalid policy mode.');
  const delay = integer(field(value, 'delaySeconds'));
  if (delay > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Invalid policy timelock.');
  return { safeAddress: key(field(value, 'safeAddress')), dailyLimit: integer(field(value, 'dailyLimit')), delaySeconds: Number(delay), mode: 'strict' in mode ? 'strict' : 'standard' };
}
function policyFacts(value: Policy): string[] {
  return [`Safe wallet: ${value.safeAddress.toBase58()}`, `Daily limit: ${value.dailyLimit} token base units`, `Timelock: ${value.delaySeconds} seconds`, `Mode: ${value.mode}`];
}
function matches(a: TransactionInstruction, b: TransactionInstruction): boolean {
  return a.programId.equals(b.programId) && a.data.equals(b.data) && a.keys.length === b.keys.length &&
    a.keys.every((account, i) => {
      const expected = b.keys[i];
      return expected && account.pubkey.equals(expected.pubkey) && account.isSigner === expected.isSigner && account.isWritable === expected.isWritable;
    });
}
export async function inspectHandoff(veto: Veto, tx: Transaction, guardian: PublicKey, mint: PublicKey): Promise<HandoffSummary> {
  // Wallets such as Phantom add a priority fee before the owner signs; that signature is checked below.
  const instructions = tx.instructions.filter(item => !isPriorityFee(item));
  const ix = instructions[0];
  if (instructions.length !== 1 || !ix || !ix.programId.equals(VETO_PROGRAM_ID)) throw new Error('Only a single Latch instruction can be co-signed. Durable nonces and other programs are rejected.');
  const program = createProgram(veto.connection);
  const decoded = (program.coder.instruction as unknown as Decoder).decode(Buffer.from(ix.data));
  if (!decoded) throw new Error('The Latch instruction could not be decoded.');
  const spec = program.idl.instructions.find(item => normalize(item.name) === normalize(decoded.name));
  if (!spec) throw new Error('Unknown Latch instruction.');
  function account(name: string): PublicKey {
    const index = spec?.accounts.findIndex(item => normalize(item.name) === normalize(name)) ?? -1;
    const found = ix?.keys[index];
    if (!found) throw new Error(`Missing ${name} account.`);
    return found.pubkey;
  }
  const owner = account('owner');
  if (!account('guardian').equals(guardian)) throw new Error('This wallet is not the guardian requested by the owner.');
  if (!tx.feePayer?.equals(owner)) throw new Error('The owner must pay for the co-sign transaction.');
  const required = tx.compileMessage().accountKeys.slice(0, tx.compileMessage().header.numRequiredSignatures);
  if (required.length !== 2 || !required.some(item => item.equals(owner)) || !required.some(item => item.equals(guardian))) throw new Error('Unexpected required signers.');
  if (!tx.signatures.find(item => item.publicKey.equals(owner))?.signature || !tx.verifySignatures(false)) throw new Error('A valid owner signature is required. Ask the owner for a fresh link.');
  let rebuilt: TransactionInstruction;
  let summary: HandoffSummary;
  if (normalize(decoded.name) === 'createvault') {
    if (!account('mint').equals(mint)) throw new Error('This vault does not use the configured devnet mint.');
    const args = field(decoded.data, 'args');
    const proposed = policy(field(args, 'policy'));
    const trusted = field(args, 'trusted');
    if (!Array.isArray(trusted)) throw new Error('Invalid trusted address list.');
    const addresses = trusted.map(key);
    rebuilt = await veto.ix.createVault({ owner, guardian, mint, ...proposed, trustedAddresses: addresses });
    summary = { title: 'Create protected vault', facts: [`Owner: ${owner.toBase58()}`, `Mint: ${mint.toBase58()}`, ...policyFacts(proposed), ...addresses.map(item => `Trusted wallet: ${item.toBase58()}`)], warnings: ['You become this vault’s guardian. Connecting alone does not protect any tokens.'] };
  } else {
    const vault = await veto.accounts.fetchVault(account('vault'));
    if (!vault || !vault.owner.equals(owner) || !vault.guardian.equals(guardian)) throw new Error('Vault ownership or guardian does not match chain data.');
    if (!vault.mint.equals(mint)) throw new Error('This vault does not use the configured devnet mint.');
    if (normalize(decoded.name) === 'updatepolicy') {
      const proposed = policy(field(decoded.data, 'newPolicy'));
      rebuilt = await veto.ix.updatePolicy(vault, guardian, proposed);
      summary = { title: 'Change vault policy', facts: [`Vault: ${vault.address.toBase58()}`, 'Current policy', ...policyFacts(vault.policy), 'Proposed policy', ...policyFacts(proposed)], warnings: ['This may reduce protection. Compare the daily limit, timelock, mode and safe address. Existing requests become stale.'] };
    } else if (normalize(decoded.name) === 'addtrustedaddress') {
      const wallet = key(field(decoded.data, 'wallet'));
      rebuilt = await veto.ix.addTrustedAddress(vault, guardian, wallet);
      summary = { title: 'Add trusted wallet', facts: [`Vault: ${vault.address.toBase58()}`, `Trusted wallet: ${wallet.toBase58()}`], warnings: ['This wallet can receive instant withdrawals within the daily limit. Existing requests become stale.'] };
    } else throw new Error('This instruction is not supported in the mobile co-sign flow.');
  }
  if (!matches(ix, rebuilt)) throw new Error('Instruction accounts or permissions do not match the SDK builder.');
  return summary;
}
