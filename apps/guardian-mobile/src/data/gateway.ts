import { getAccount, getMint, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { PublicKey } from '@solana/web3.js';
import type { Veto, VetoEvent } from '@veto/sdk';
import { messageFor } from '../domain/guardian';
import type { ActivityItem, GuardedRequest, GuardedVault, TokenInfo } from './models';

const ACTIVITY_LIMIT_PER_VAULT = 12;
const eventCopy: Partial<Record<VetoEvent['name'], { title: string; status: string }>> = {
  vaultCreated: { title: 'Vault created', status: 'Protected' },
  deposited: { title: 'Deposit received', status: 'Confirmed' },
  withdrawalRequested: { title: 'Withdrawal requested', status: 'Waiting' },
  withdrawalApproved: { title: 'Withdrawal approved', status: 'Approved' },
  withdrawalCanceled: { title: 'Withdrawal canceled', status: 'Canceled' },
  withdrawalExecuted: { title: 'Withdrawal executed', status: 'Executed' },
  trustedWithdrawal: { title: 'Trusted withdrawal', status: 'Executed' },
  vaultFrozen: { title: 'Vault frozen', status: 'Frozen' },
  vaultUnfrozen: { title: 'Vault unfrozen', status: 'Protected' },
  rescued: { title: 'Rescued to safe address', status: 'Rescued' },
};

export function createGuardianGateway(veto: Veto, mint: PublicKey, configuredToken: TokenInfo) {
  async function vaults(guardian: PublicKey): Promise<GuardedVault[]> {
    const [all, mintInfo] = await Promise.all([
      veto.accounts.listVaultsByGuardian(guardian), getMint(veto.connection, mint, 'confirmed', TOKEN_PROGRAM_ID),
    ]);
    if (mintInfo.decimals !== configuredToken.decimals) throw new Error('Configured token precision does not match the devnet mint.');
    const token: TokenInfo = { decimals: mintInfo.decimals, symbol: configuredToken.symbol };
    return Promise.all(all.filter(v => v.mint.equals(mint)).map(async vault => {
      try {
        const response = await veto.connection.getTokenAccountBalance(vault.tokenAccount, 'confirmed');
        return { vault, balance: BigInt(response.value.amount), balanceError: null, token };
      } catch (error) {
        return { vault, balance: null, balanceError: messageFor(error), token };
      }
    }));
  }
  async function requests(rows: readonly GuardedVault[]): Promise<GuardedRequest[]> {
    const groups = await Promise.all(rows.map(async ({ vault, token }) => {
      const open = await veto.accounts.listRequests(vault.address);
      return Promise.all(open.map(async request => {
        try {
          const destination = await getAccount(veto.connection, request.destination, 'confirmed', TOKEN_PROGRAM_ID);
          if (!destination.mint.equals(vault.mint)) throw new Error('Request destination mint does not match its vault.');
          return { request, vault, token, destinationOwner: destination.owner.toBase58(), trusted: vault.trusted.some(key => key.equals(destination.owner)) };
        } catch {
          return { request, vault, token, destinationOwner: null, trusted: null };
        }
      }));
    }));
    return groups.flat().sort((a, b) => b.request.requestedAt - a.request.requestedAt);
  }
  async function activity(rows: readonly GuardedVault[]): Promise<ActivityItem[]> {
    const groups = await Promise.all(rows.map(async ({ vault, token }) => {
      const signatures = await veto.connection.getSignaturesForAddress(vault.address, { limit: ACTIVITY_LIMIT_PER_VAULT }, 'confirmed');
      const events = await Promise.all(signatures.filter(item => !item.err).map(async item => {
        const decoded = await veto.eventsOf(item.signature);
        return decoded.flatMap((event, index): ActivityItem[] => {
          if (!('vault' in event.data) || !event.data.vault.equals(vault.address)) return [];
          const copy = eventCopy[event.name] ?? { title: 'Vault policy updated', status: 'Confirmed' };
          return [{ id: `${item.signature}:${index}`, ...copy, signature: item.signature, vault: vault.address.toBase58(),
            timestamp: item.blockTime ?? null, amount: 'amount' in event.data ? BigInt(event.data.amount.toString()) : null, token }];
        });
      }));
      return events.flat();
    }));
    return groups.flat().sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
  }
  return { vaults, requests, activity };
}
