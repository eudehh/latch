import { createAssociatedTokenAccountIdempotentInstruction, getAssociatedTokenAddressSync } from '@solana/spl-token';
import { type PublicKey } from '@solana/web3.js';
import { chunk, FREEZE_ALL_BATCH, type TransactionSigner, type Vault, type Veto } from '@veto/sdk';
import { approvalBlockReason } from '../domain/guardian';
import type { GuardianAction } from './models';

export async function executeGuardianAction(veto: Veto, signer: TransactionSigner, action: GuardianAction, address: PublicKey, requestAddress?: PublicKey) {
  const vault = await veto.accounts.fetchVault(address);
  if (!vault) throw new Error('The vault no longer exists. Refresh chain data.');
  if (!vault.guardian.equals(signer.publicKey)) throw new Error('Only this vault’s registered guardian can act.');
  if (action === 'freeze') return veto.send([await veto.ix.freeze(vault, signer.publicKey)], [signer]);
  if (action === 'unfreeze') return veto.send([await veto.ix.unfreeze(vault, signer.publicKey, false)], [signer]);
  if (action === 'rescue') {
    if (vault.status !== 'frozen') throw new Error('Freeze this vault before rescuing.');
    const destination = getAssociatedTokenAddressSync(vault.mint, vault.policy.safeAddress, true);
    const ensure = createAssociatedTokenAccountIdempotentInstruction(signer.publicKey, destination, vault.policy.safeAddress, vault.mint);
    return veto.send([ensure, await veto.ix.rescue(vault, signer.publicKey, destination)], [signer]);
  }
  if (!requestAddress) throw new Error('A withdrawal request is required.');
  const request = await veto.accounts.fetchRequest(requestAddress);
  if (!request || !request.vault.equals(vault.address)) throw new Error('The request is missing or belongs to another vault.');
  if (action === 'cancel') return veto.send([await veto.ix.cancelWithdrawal(vault, signer.publicKey, requestAddress)], [signer]);
  const reason = approvalBlockReason(vault, request);
  if (reason) throw new Error(reason);
  return veto.send([await veto.ix.approveWithdrawal(vault, signer.publicKey, requestAddress)], [signer]);
}

export async function freezeGuardedVaults(veto: Veto, signer: TransactionSigner): Promise<string[]> {
  const vaults: Vault[] = await veto.accounts.listVaultsByGuardian(signer.publicKey);
  const active = vaults.filter(vault => vault.status === 'active');
  const signatures: string[] = [];
  for (const batch of chunk(active, FREEZE_ALL_BATCH)) {
    try {
      const result = await veto.send([await veto.ix.freezeAll(signer.publicKey, batch.map(v => v.address))], [signer]);
      signatures.push(result.signature);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Wallet or network failure.';
      throw new Error(`${signatures.length} freeze batch(es) confirmed; remaining vaults may still be active. ${detail}`);
    }
  }
  return signatures;
}
